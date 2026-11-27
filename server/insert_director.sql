INSERT INTO users (name, email, password_hash, role)
VALUES ('Dr. Meenakshi Mazumdar', 'meenakshi.mazumdar@smartcampus.com', '$2b$10$8Rwlvqg1Al1UtIS9R1akIOQoQH1qZncxaYaAS033kzhqKSE7/jYrC', 'director')
ON CONFLICT (email) DO NOTHING;