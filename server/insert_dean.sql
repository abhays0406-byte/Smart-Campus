
INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. S. S. Chauhan', 'ss.chauhan@smartcampus.com', '$2b$10$ofSzoux4FcgQXdY.GGr0sucPb2ZrjghpOaV3DXYB/iw0tJUKui4Zi', 'dean')
ON CONFLICT (email) DO NOTHING;
