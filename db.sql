
CREATE DATABASE minisocial;

USE minisocial;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    bio TEXT DEFAULT '',
    profile_pic VARCHAR(255) DEFAULT 'default.png',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================
-- Posts Table
-- ==========================
CREATE TABLE posts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    image VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================
-- Comments Table
-- ==========================
CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================
-- Likes Table
-- ==========================
CREATE TABLE likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,

    UNIQUE(post_id,user_id),

    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================
-- Followers Table
-- ==========================
CREATE TABLE followers (
    id INT AUTO_INCREMENT PRIMARY KEY,

    follower_id INT NOT NULL,

    following_id INT NOT NULL,

    UNIQUE(follower_id,following_id),

    FOREIGN KEY(follower_id) REFERENCES users(id) ON DELETE CASCADE,

    FOREIGN KEY(following_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================
-- Sample User
-- Password: 123456
-- (Replace with hashed password after registration)
-- ==========================
INSERT INTO users(username,email,password,bio)
VALUES
(
'Admin',
'admin@gmail.com',
'123456',
'I am Admin'
);
