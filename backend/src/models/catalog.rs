//! The produce categories and regions: public lists for the app, full lists for the admin.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

/// A name in both languages.
#[derive(Serialize)]
pub struct Names {
    pub en: String,
    pub fr: String,
}

/// One category or region as buyers and sellers see it (active ones only).
#[derive(Serialize)]
pub struct CatalogItem {
    pub slug: String,
    pub name: Names,
}

#[derive(Serialize)]
pub struct Catalog {
    pub categories: Vec<CatalogItem>,
    pub regions: Vec<CatalogItem>,
}

/// One row as the database gives it.
#[derive(FromRow)]
pub struct CatalogRow {
    pub slug: String,
    pub name_en: String,
    pub name_fr: String,
    pub active: bool,
    /// Listings in a category, or sellers in a region.
    pub used: i64,
}

/// One category or region in the admin's list.
#[derive(Serialize)]
pub struct AdminCatalogItem {
    pub slug: String,
    pub name: Names,
    pub active: bool,
    pub used: i64,
}

#[derive(Serialize)]
pub struct AdminCatalog {
    pub categories: Vec<AdminCatalogItem>,
    pub regions: Vec<AdminCatalogItem>,
}

#[derive(Deserialize)]
pub struct ActiveInput {
    pub active: bool,
}

#[derive(Deserialize)]
pub struct NewCategory {
    pub name_en: String,
    #[serde(default)]
    pub name_fr: String,
}

impl From<CatalogRow> for AdminCatalogItem {
    fn from(r: CatalogRow) -> Self {
        Self {
            slug: r.slug,
            name: Names {
                en: r.name_en,
                fr: r.name_fr,
            },
            active: r.active,
            used: r.used,
        }
    }
}

impl From<CatalogRow> for CatalogItem {
    fn from(r: CatalogRow) -> Self {
        Self {
            slug: r.slug,
            name: Names {
                en: r.name_en,
                fr: r.name_fr,
            },
        }
    }
}
