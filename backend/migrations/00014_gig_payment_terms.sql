-- +goose Up
ALTER TABLE gigs
    ADD COLUMN payment_timing text NOT NULL DEFAULT 'by_agreement'
        CHECK (payment_timing IN ('by_agreement', 'before_work', 'after_work', 'advance_and_balance')),
    ADD COLUMN payment_method text NOT NULL DEFAULT 'by_agreement'
        CHECK (payment_method IN ('by_agreement', 'cash', 'bank_transfer')),
    ADD COLUMN requires_self_employed boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE gigs
    DROP COLUMN requires_self_employed,
    DROP COLUMN payment_method,
    DROP COLUMN payment_timing;
