-- Direct messages, optionally tied to a skill exchange.
CREATE TABLE IF NOT EXISTS messages (
    message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sender_id BIGINT NOT NULL REFERENCES users(user_id),
    recipient_id BIGINT NOT NULL REFERENCES users(user_id),
    request_id BIGINT REFERENCES exchange_requests(request_id) ON DELETE SET NULL,
    message_text TEXT NOT NULL,
    sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP,
    CONSTRAINT messages_distinct_users CHECK (sender_id <> recipient_id),
    CONSTRAINT messages_nonblank CHECK (length(trim(message_text)) > 0),
    CONSTRAINT messages_read_after_sent CHECK (read_at IS NULL OR read_at >= sent_at)
);

-- One review by each reviewer per completed exchange. Completion is enforced in API/service logic.
CREATE TABLE IF NOT EXISTS reviews (
    review_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES exchange_requests(request_id),
    reviewer_id BIGINT NOT NULL REFERENCES users(user_id),
    reviewee_id BIGINT NOT NULL REFERENCES users(user_id),
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT reviews_distinct_users CHECK (reviewer_id <> reviewee_id),
    CONSTRAINT reviews_one_per_reviewer_per_exchange UNIQUE (request_id, reviewer_id)
);
