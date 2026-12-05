-- Run after all migrations and seed. Transaction always rolled back.
BEGIN;
DO $$
DECLARE
    first_user BIGINT;
    second_user BIGINT;
    a_skill BIGINT;
    exchange_id BIGINT;
BEGIN
    INSERT INTO users (full_name,email,password_hash) VALUES
      ('Database Test Learner','db-test-learner@invalid.example','not-a-real-password-hash') RETURNING user_id INTO first_user;
    INSERT INTO users (full_name,email,password_hash) VALUES
      ('Database Test Teacher','db-test-teacher@invalid.example','not-a-real-password-hash') RETURNING user_id INTO second_user;
    SELECT skill_id INTO a_skill FROM skills WHERE skill_name = 'Python Programming';
    IF a_skill IS NULL THEN RAISE EXCEPTION 'Missing seeded Python skill'; END IF;
    INSERT INTO user_skills (user_id,skill_id,skill_type) VALUES (first_user,a_skill,'learn'),(second_user,a_skill,'teach');
    INSERT INTO exchange_requests (learner_id,teacher_id,skill_id,status) VALUES
      (first_user,second_user,a_skill,'completed') RETURNING request_id INTO exchange_id;
    INSERT INTO messages (sender_id,recipient_id,request_id,message_text) VALUES
      (first_user,second_user,exchange_id,'Hello from database test');
    INSERT INTO reviews (request_id,reviewer_id,reviewee_id,rating,comment) VALUES
      (exchange_id,first_user,second_user,5,'Helpful session');
    IF NOT EXISTS (SELECT 1 FROM messages WHERE request_id = exchange_id) THEN RAISE EXCEPTION 'Message insert failed'; END IF;
    IF NOT EXISTS (SELECT 1 FROM reviews WHERE request_id = exchange_id AND rating = 5) THEN RAISE EXCEPTION 'Review insert failed'; END IF;
    RAISE NOTICE 'MindLend database smoke test passed';
END $$;
ROLLBACK;
