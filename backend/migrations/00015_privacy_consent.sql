-- +goose Up
ALTER TABLE users ADD COLUMN privacy_consent_version text,
    ADD COLUMN privacy_consent_at timestamptz,
    ADD CONSTRAINT users_privacy_consent_pair CHECK (
        (privacy_consent_version IS NULL) = (privacy_consent_at IS NULL)
    );

-- +goose Down
ALTER TABLE users DROP COLUMN privacy_consent_version,
    DROP COLUMN privacy_consent_at;
