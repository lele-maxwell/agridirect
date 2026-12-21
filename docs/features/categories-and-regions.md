# Feature: Categories and regions (admin)

**Status:** approved
**Date:** 2026-12-21

## Who needs it and why

The team decides which kinds of produce can be listed and which regions are in the pilot, without a
new release. The prototype's More > Categories & regions screen does this.

## What the user does (step by step)

1. The admin opens More > Categories & regions.
2. **Categories:** each category has a Visible switch. Turning it off stops new listings in it and hides it
   from the buyers' filters and the home page; existing listings stay as they are. **Add** creates a new
   category from a name (English; French is optional and defaults to the same).
3. **Pilot regions:** tap a region to turn it on (check mark) or off. An off region cannot be chosen when
   registering or changing the shop place, and is hidden from the buyers' region filter; sellers already there stay.
4. At least one category and one region must stay on.

## What is shown (screens, in English and French)

- A list of categories with "Visible" and a switch, an "Add" box ("New category, e.g. Palm oil"), and the
  "Pilot regions" chips. Messages: "Category added", "This name already exists", "Keep at least one on".
- The app (buyers and sellers) reads the lists from `GET /api/v1/catalog` and keeps the built-in lists
  as a fallback when there is no network. A new category shows its own name until a translation is added.

## What is stored

Nothing new in the tables: `produce_categories` and `regions` already have `name_en`, `name_fr`, `active`
and `sort_order`. A new category gets a slug made from its name and goes to the end. Every change is
written to the activity log (category added, shown, hidden; region on, off).

## Works offline? How?

Admin screens need the network. For everyone else the last catalog is cached and the built-in lists are the fallback.

## Out of scope

- Renaming or deleting a category or region, reordering, and new regions (the ten are fixed).
- Category photos on the home page: a new category shows a plain leaf placeholder.

## Open questions

None.
