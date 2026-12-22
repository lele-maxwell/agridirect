# AgriDirect documentation

Start here. Everything we decided about the product, the design and the technical setup.

| Document | What it holds |
|---|---|
| [product/original-spec.md](product/original-spec.md) | The founder's requirements brief (v1.0), as written. |
| [product/product-and-design.md](product/product-and-design.md) | Roles, buyer, farmer and admin flows, every page, the design guide (colours, type, components) and open items. **Wins over the spec where they differ.** |
| [features/](features/) | One short note per feature, written before the code (copy of `templates/feature.md`). |
| [architecture/architecture.md](architecture/architecture.md) | Stack, system architecture, data model, API, auth, storage, notifications, PWA and offline, bundles, hosting and cost, phased plan, open decisions. |
| [architecture/deployment.md](architecture/deployment.md) | The server, the containers and their memory limits, how a deploy works, first-time server setup. |
| [architecture/ci-cd.md](architecture/ci-cd.md) | Branches, every GitHub Actions workflow, releases, images, repository secrets. |
| [architecture/decisions/](architecture/decisions/) | One short note per big technical choice. |
| [progress.md](progress.md) | What is done and what comes next. |
| [templates/](templates/) | Templates for a feature note and a decision note. |

## Open decisions (placeholders in the code)

| Decision | Where the placeholder is |
|---|---|
| OTP channel (SMS gateway, Twilio, WhatsApp) | `OTP_CHANNEL` in `.env.example`; `backend/keycloak/phone-otp/.../OtpSender.java` |
| Mobile Money provider | `NOTCHPAY_*` in `.env.example` (Notch Pay, decision 0005) |
| Server size, 4 GB or 8 GB | memory limits in `.env.example` and `deploy/compose.prod.yml` |
| Domain | `AGRIDIRECT_DOMAIN` in `.env.example` |
