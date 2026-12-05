-- Index foreign-key and filtering columns used by backend endpoints.
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_type ON user_skills(skill_id, skill_type);
CREATE INDEX IF NOT EXISTS idx_exchange_requests_learner_status ON exchange_requests(learner_id, status);
CREATE INDEX IF NOT EXISTS idx_exchange_requests_teacher_status ON exchange_requests(teacher_id, status);
CREATE INDEX IF NOT EXISTS idx_exchange_requests_skill ON exchange_requests(skill_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_recipient_time ON messages(sender_id, recipient_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_sender_time ON messages(recipient_id, sender_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id);
