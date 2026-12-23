//! Public listing and seller shapes: the database rows and the JSON the API returns.
//! Texts come in both languages (`{ "en", "fr" }`) so one cached answer serves everyone.
//! No phone number or email is ever part of these shapes.

use serde::Serialize;
use sqlx::FromRow;

#[derive(Serialize)]
pub struct Text {
    pub en: String,
    pub fr: String,
}

impl Text {
    fn new(en: String, fr: String) -> Self {
        Self { en, fr }
    }
}

/// One photo: its id (to remove it) and the address a browser shows it from.
#[derive(Serialize)]
pub struct Photo {
    pub id: String,
    pub url: String,
    /// A small copy for lists; the same as `url` when there is none.
    pub small: String,
}

#[derive(Serialize)]
pub struct Price {
    pub amount: f64,
    pub unit: String,
    pub currency: String,
}

#[derive(Serialize)]
pub struct Region {
    pub slug: String,
    pub name: Text,
}

#[derive(Serialize)]
pub struct SellerRef {
    pub id: String,
    pub name: String,
    /// `farm` or `coop`.
    pub kind: String,
}

#[derive(Serialize)]
pub struct ListingView {
    pub id: String,
    pub category: String,
    pub title: Text,
    pub description: Text,
    pub grade: Text,
    pub pickup: Text,
    pub quantity: f64,
    pub unit: String,
    pub min_order_qty: f64,
    /// Kilos in one bag, when a unit is "bag".
    pub bag_size_kg: Option<f64>,
    pub price: Option<Price>,
    pub region: Region,
    pub town: String,
    pub available_until: String,
    pub updated_at: String,
    pub demo: bool,
    pub seller: SellerRef,
    pub photos: Vec<Photo>,
}

#[derive(Serialize)]
pub struct SellerView {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub bio: Text,
    pub town: Option<String>,
    pub region: Option<Region>,
    pub member_since: i32,
    pub usual_reply_minutes: Option<i32>,
    pub active_listings: i64,
    pub demo: bool,
    /// The shop's profile photo or logo, if it has one.
    pub photo: Option<String>,
}

pub fn kind_of(role: &str) -> String {
    if role == "cooperative" {
        "coop"
    } else {
        "farm"
    }
    .to_string()
}

#[derive(FromRow)]
pub struct ListingRow {
    pub id: String,
    pub category: String,
    pub title_en: String,
    pub title_fr: String,
    pub description_en: String,
    pub description_fr: String,
    pub grade_en: String,
    pub grade_fr: String,
    pub pickup_en: String,
    pub pickup_fr: String,
    pub quantity: f64,
    pub unit: String,
    pub min_order_qty: f64,
    pub bag_size_kg: Option<f64>,
    pub price: Option<f64>,
    pub price_unit: Option<String>,
    pub currency: String,
    pub region_slug: String,
    pub region_en: String,
    pub region_fr: String,
    pub town: String,
    pub available_until: String,
    pub updated_at: String,
    pub is_demo: bool,
    pub seller_id: String,
    pub seller_name: String,
    pub seller_role: String,
}

impl From<ListingRow> for ListingView {
    fn from(r: ListingRow) -> Self {
        let price = match (r.price, r.price_unit) {
            (Some(amount), Some(unit)) => Some(Price {
                amount,
                unit,
                currency: r.currency,
            }),
            _ => None,
        };
        Self {
            id: r.id,
            category: r.category,
            title: Text::new(r.title_en, r.title_fr),
            description: Text::new(r.description_en, r.description_fr),
            grade: Text::new(r.grade_en, r.grade_fr),
            pickup: Text::new(r.pickup_en, r.pickup_fr),
            quantity: r.quantity,
            unit: r.unit,
            min_order_qty: r.min_order_qty,
            bag_size_kg: r.bag_size_kg,
            price,
            region: Region {
                slug: r.region_slug,
                name: Text::new(r.region_en, r.region_fr),
            },
            town: r.town,
            available_until: r.available_until,
            updated_at: r.updated_at,
            demo: r.is_demo,
            seller: SellerRef {
                id: r.seller_id,
                name: r.seller_name,
                kind: kind_of(&r.seller_role),
            },
            photos: Vec::new(), // filled in by the service, which knows where photos live
        }
    }
}

#[derive(FromRow)]
pub struct SellerRow {
    pub id: String,
    pub name: String,
    pub role: String,
    pub bio_en: String,
    pub bio_fr: String,
    pub town: Option<String>,
    pub region_slug: Option<String>,
    pub region_en: Option<String>,
    pub region_fr: Option<String>,
    pub member_since: i32,
    pub usual_reply_minutes: Option<i32>,
    pub active_listings: i64,
    pub is_demo: bool,
    pub photo_key: Option<String>,
}

impl From<SellerRow> for SellerView {
    fn from(r: SellerRow) -> Self {
        let region = match (r.region_slug, r.region_en, r.region_fr) {
            (Some(slug), Some(en), Some(fr)) => Some(Region {
                slug,
                name: Text::new(en, fr),
            }),
            _ => None,
        };
        Self {
            id: r.id,
            name: r.name,
            kind: kind_of(&r.role),
            bio: Text::new(r.bio_en, r.bio_fr),
            town: r.town,
            region,
            member_since: r.member_since,
            usual_reply_minutes: r.usual_reply_minutes,
            active_listings: r.active_listings,
            demo: r.is_demo,
            photo: None, // the service adds the address when storage is configured
        }
    }
}

/// What the caller may filter and sort by, already checked.
pub struct ListingFilter {
    pub category: Option<String>,
    pub region: Option<String>,
    /// Database role: `farmer` or `cooperative`.
    pub role: Option<&'static str>,
    /// ILIKE pattern, special characters escaped.
    pub search: Option<String>,
    pub sort: Sort,
    pub limit: i64,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Sort {
    Recent,
    Quantity,
    Until,
}
