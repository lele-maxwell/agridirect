//! Bundles: offer, start a purchase, follow it, and settle it when Notch Pay says it was paid.
//!
//! Money rules: the price, listings and days come from Platform rules on the server; a purchase becomes
//! `paid` only after we asked Notch Pay and the answer is `complete` for the amount and reference we sent.
//! A webhook is only a nudge to ask; it is never believed on its own.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::bundle::{AdminBundles, Offer, Pack, Purchase, PurchaseInput, PurchaseRow},
    notchpay::{NotchPay, Outcome, ProviderError, Remote, parse_event},
    repositories::{bundles as repo, listing_space, rules as rules_repo},
    services::{listings::is_uuid, my_listings::require_seller, profiles::require_admin},
};

/// The pack on sale with the numbers the seller saw. None when the team changed the packs meanwhile
/// (or the app was tampered with), so a seller never pays a price they did not see.
pub fn on_sale(packs: &[Pack], seen: Pack) -> Option<Pack> {
    packs.iter().copied().find(|p| *p == seen)
}

pub async fn offer(
    db: &PgPool,
    pay: Option<&NotchPay>,
    user: &AuthUser,
) -> Result<Offer, ApiError> {
    require_seller(db, user).await?;
    let rules = rules_repo::get(db).await?;
    Ok(Offer {
        packs: rules_repo::packs(db).await?,
        days: rules.bundle_days,
        currency: "XAF",
        available: pay.is_some(),
    })
}

/// A Cameroon Mobile Money number: 9 digits starting with 6, with or without +237. Returns `+237…`.
pub fn normalize_phone(raw: &str) -> Option<String> {
    let digits: String = raw
        .chars()
        .filter(|c| !matches!(c, ' ' | '-' | '.' | '(' | ')'))
        .collect();
    let digits = digits.strip_prefix('+').unwrap_or(&digits);
    let local = digits.strip_prefix("237").unwrap_or(digits);
    if local.len() == 9 && local.starts_with('6') && local.bytes().all(|b| b.is_ascii_digit()) {
        Some(format!("+237{local}"))
    } else {
        None
    }
}

fn channel_code(channel: &str) -> Option<&'static str> {
    match channel {
        "mtn" => Some("cm.mtn"),
        "orange" => Some("cm.orange"),
        _ => None,
    }
}

/// Starts a purchase and sends the prompt to the seller's phone.
pub async fn start(
    db: &PgPool,
    pay: Option<&NotchPay>,
    user: &AuthUser,
    input: PurchaseInput,
) -> Result<Purchase, ApiError> {
    require_seller(db, user).await?;
    let channel = channel_code(&input.channel).ok_or(ApiError::BadRequest("invalid_channel"))?;
    let phone = normalize_phone(&input.phone).ok_or(ApiError::BadRequest("invalid_phone"))?;
    let pay = pay.ok_or(ApiError::Unavailable)?;
    let rules = rules_repo::get(db).await?;
    let pack = on_sale(&rules_repo::packs(db).await?, input.pack)
        .ok_or(ApiError::Conflict("price_changed"))?;
    let last3 = &phone[phone.len() - 3..];

    let id = repo::insert(
        db,
        &user.id,
        channel,
        pack.price,
        pack.slots,
        rules.bundle_days,
        last3,
    )
    .await?
    .ok_or(ApiError::Conflict("payment_waiting"))?;
    let row = repo::row(db, &id).await?.ok_or(ApiError::Internal)?;

    let provider_ref = match pay
        .create(
            &row.reference,
            row.amount,
            "AgriDirect listing bundle",
            &phone,
        )
        .await
    {
        Ok(r) => r,
        Err(_) => {
            repo::close(db, &id, "failed").await?;
            return Err(ApiError::Unavailable);
        }
    };
    repo::set_provider_ref(db, &id, &provider_ref).await?;

    match pay.charge(&provider_ref, channel, &phone).await {
        Ok(()) => repo::set_processing(db, &id).await?,
        Err(ProviderError::Refused) => {
            repo::close(db, &id, "failed").await?;
            return Err(ApiError::BadRequest("phone_not_accepted"));
        }
        Err(ProviderError::Unreachable) => {
            // Unknown whether the prompt went out. "expired" frees the seller to try again, and a
            // payment that did go through is still recognised later (see `mark_paid`).
            repo::close(db, &id, "expired").await?;
            return Err(ApiError::Unavailable);
        }
    }
    repo::find_mine(db, &user.id, &id)
        .await?
        .ok_or(ApiError::Internal)
}

/// One of the seller's own purchases. While it is still waiting, this also asks Notch Pay now and
/// then (at most every 15 seconds), so a missed webhook never leaves the seller waiting.
pub async fn status(
    db: &PgPool,
    pay: Option<&NotchPay>,
    user: &AuthUser,
    id: &str,
) -> Result<Purchase, ApiError> {
    require_seller(db, user).await?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let mine = repo::find_mine(db, &user.id, id)
        .await?
        .ok_or(ApiError::NotFound)?;
    if let (Some(pay), "pending" | "processing") = (pay, mine.status.as_str())
        && let Some(row) = repo::row(db, id).await?
        && row.check_due
        && let Some(r) = row.provider_ref.clone()
    {
        settle(db, pay, &r).await;
        return repo::find_mine(db, &user.id, id)
            .await?
            .ok_or(ApiError::NotFound);
    }
    Ok(mine)
}

/// What to do with a purchase, given what Notch Pay reports. Pure, so it is tested without a network.
#[derive(Debug, PartialEq, Eq)]
pub enum Decision {
    MarkPaid,
    Close(&'static str),
    /// Notch Pay says paid but the amount or reference is not ours: nothing changes, the team looks.
    Mismatch,
    Wait,
}

pub fn decide(p: &PurchaseRow, remote: &Remote) -> Decision {
    match remote.outcome {
        Outcome::Paid => {
            if i64::from(p.amount) == remote.amount && p.reference == remote.merchant_reference {
                Decision::MarkPaid
            } else {
                Decision::Mismatch
            }
        }
        Outcome::Failed => Decision::Close("failed"),
        Outcome::Expired => Decision::Close("expired"),
        Outcome::Waiting => Decision::Wait,
    }
}

/// Asks Notch Pay about a payment and applies the answer. Failures are logged and left for the next
/// check; nothing here can add a bundle without Notch Pay confirming it.
pub async fn settle(db: &PgPool, pay: &NotchPay, provider_ref: &str) {
    let result: Result<(), String> = async {
        let Some(p) = repo::by_provider_ref(db, provider_ref)
            .await
            .map_err(|e| e.to_string())?
        else {
            return Ok(());
        };
        let remote = pay.fetch(provider_ref).await.map_err(|e| format!("{e:?}"))?;
        repo::touch_checked(db, &p.id).await.map_err(|e| e.to_string())?;
        match decide(&p, &remote) {
            Decision::MarkPaid => {
                if repo::mark_paid(db, &p.id).await.map_err(|e| e.to_string())? {
                    tracing::info!(purchase = %p.id, "bundle paid");
                }
            }
            Decision::Close(status) => {
                repo::close(db, &p.id, status).await.map_err(|e| e.to_string())?;
            }
            Decision::Mismatch => {
                tracing::error!(purchase = %p.id, "payment confirmed with a different amount or reference: needs a look");
            }
            Decision::Wait => {}
        }
        Ok(())
    }
    .await;
    if let Err(e) = result {
        tracing::warn!(error = %e, "could not settle a payment now; it will be checked again");
    }
}

/// A webhook from Notch Pay. Returns the payment to check when there is one: the caller answers 200
/// at once and checks in the background (Notch Pay wants an answer within 5 seconds).
pub async fn webhook(
    db: &PgPool,
    pay: Option<&NotchPay>,
    body: &[u8],
    signature: Option<&str>,
) -> Result<Option<String>, ApiError> {
    let pay = pay.ok_or(ApiError::Unavailable)?;
    if !signature.is_some_and(|s| pay.signature_ok(body, s)) {
        tracing::warn!("a webhook with a missing or wrong signature was refused");
        return Err(ApiError::Unauthorized);
    }
    let event = parse_event(body).ok_or(ApiError::BadRequest("invalid_body"))?;
    if !event.kind.starts_with("payment.") {
        return Ok(None);
    }
    let purchase = repo::by_provider_ref(db, &event.provider_ref).await?;
    let event_id = format!("{}:{}", event.kind, event.provider_ref);
    let is_new = repo::record_event(
        db,
        &event_id,
        &event.kind,
        purchase.as_ref().map(|p| p.id.as_str()),
    )
    .await?;
    Ok((is_new && purchase.is_some()).then_some(event.provider_ref))
}

/// The safety-net job: asks about purchases waiting too long, then expires the ones nobody paid.
pub async fn check_waiting(db: &PgPool, pay: &NotchPay) {
    match repo::waiting_too_long(db).await {
        Ok(refs) => {
            for r in refs {
                settle(db, pay, &r).await;
            }
        }
        Err(e) => tracing::warn!(error = %e, "could not list payments to check"),
    }
    match repo::expire_old(db).await {
        Ok(n) if n > 0 => tracing::info!(purchases = n, "expired unpaid bundle purchases"),
        Ok(_) => {}
        Err(e) => tracing::warn!(error = %e, "could not expire unpaid purchases"),
    }
}

/// Pauses the newest live listings of sellers whose bundle ended and who are now over their limit.
pub async fn handle_ended(db: &PgPool) {
    let sellers = match listing_space::sellers_with_ended_bundles(db).await {
        Ok(s) => s,
        Err(e) => return tracing::warn!(error = %e, "could not list ended bundles"),
    };
    for seller in sellers {
        match listing_space::handle_ended(db, &seller).await {
            Ok(n) => tracing::info!(listings = n, "a bundle ended; listings paused for space"),
            Err(e) => {
                tracing::warn!(error = %e, "could not handle an ended bundle; will try again")
            }
        }
    }
}

pub async fn admin_list(db: &PgPool, user: &AuthUser) -> Result<AdminBundles, ApiError> {
    require_admin(user)?;
    let (confirmed_total, active) = repo::admin_totals(db).await?;
    Ok(AdminBundles {
        confirmed_total,
        active,
        purchases: repo::admin_list(db).await?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn purchase() -> PurchaseRow {
        PurchaseRow {
            id: "p1".into(),
            reference: "bndl_abc".into(),
            amount: 1000,
            provider_ref: Some("trx.1".into()),
            check_due: true,
        }
    }

    fn remote(outcome: Outcome, amount: i64, reference: &str) -> Remote {
        Remote {
            outcome,
            amount,
            merchant_reference: reference.into(),
        }
    }

    #[test]
    fn phones_are_normalised_or_refused() {
        for ok in [
            "670000000",
            "+237670000000",
            "237670000000",
            "+237 670 00 00 00",
            "6-90-00-00-00",
        ] {
            assert!(normalize_phone(ok).is_some(), "{ok}");
        }
        assert_eq!(
            normalize_phone("670000000").as_deref(),
            Some("+237670000000")
        );
        assert_eq!(
            normalize_phone("+237 690 000 000").as_deref(),
            Some("+237690000000")
        );
        for bad in [
            "",
            "12345",
            "570000000",
            "+23367000000",
            "6700000000",
            "67000000a",
            "+33612345678",
        ] {
            assert_eq!(normalize_phone(bad), None, "{bad}");
        }
    }

    #[test]
    fn only_a_pack_on_sale_at_its_price_can_be_bought() {
        let pack = |slots, price| Pack { slots, price };
        let packs = [pack(5, 1000), pack(15, 2700)];
        assert_eq!(on_sale(&packs, pack(15, 2700)), Some(pack(15, 2700)));
        assert_eq!(on_sale(&packs, pack(15, 100)), None);
        assert_eq!(on_sale(&packs, pack(60, 2700)), None);
        assert_eq!(on_sale(&[], pack(5, 1000)), None);
    }

    #[test]
    fn only_the_two_operators_are_accepted() {
        assert_eq!(channel_code("mtn"), Some("cm.mtn"));
        assert_eq!(channel_code("orange"), Some("cm.orange"));
        assert_eq!(channel_code("cm.mtn"), None);
        assert_eq!(channel_code("visa"), None);
    }

    #[test]
    fn a_matching_confirmed_payment_is_paid() {
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Paid, 1000, "bndl_abc")),
            Decision::MarkPaid
        );
    }

    #[test]
    fn a_wrong_amount_or_reference_is_never_paid() {
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Paid, 100, "bndl_abc")),
            Decision::Mismatch
        );
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Paid, 1000, "bndl_other")),
            Decision::Mismatch
        );
    }

    #[test]
    fn failed_expired_and_waiting_payments_add_nothing() {
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Failed, 1000, "bndl_abc")),
            Decision::Close("failed")
        );
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Expired, 1000, "bndl_abc")),
            Decision::Close("expired")
        );
        assert_eq!(
            decide(&purchase(), &remote(Outcome::Waiting, 1000, "bndl_abc")),
            Decision::Wait
        );
    }
}
