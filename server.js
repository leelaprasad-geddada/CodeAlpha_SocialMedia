const express = require("express");
const mysql = require("mysql2");
const session = require("express-session");
const bcrypt = require("bcrypt");
const bodyParser = require("body-parser");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const app = express();

// ===========================
// Middleware
// ===========================

app.use(cors());

app.use(bodyParser.json());

app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static("public"));

app.use("/uploads", express.static("uploads"));

app.use(
    session({
        secret: "socialmedia_secret_key",
        resave: false,
        saveUninitialized: false,
    })
);

// ===========================
// Database Connection
// ===========================

const db = mysql.createConnection({
    host: "localhost",
    user: "hema",
    password: "hema@123",
    database: "minisocial",
});

db.connect((err) => {
    if (err) {
        console.log(err);
    } else {
        console.log("MySQL Connected");
    }
});

// ===========================
// Multer Storage
// ===========================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },

    filename: (req, file, cb) => {
        cb(
            null,
            Date.now() + path.extname(file.originalname)
        );
    },
});

const upload = multer({
    storage: storage,
});

// ===========================
// HOME
// ===========================

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/login.html");
});

// ===========================
// REGISTER
// ===========================

app.post("/api/register", async (req, res) => {

    const { username, email, password } = req.body;

    if (!username || !email || !password) {

        return res.json({
            success: false,
            message: "All fields required",
        });

    }

    db.query(
        "SELECT * FROM users WHERE email=?",
        [email],
        async (err, result) => {

            if (err) return res.json(err);

            if (result.length > 0) {

                return res.json({
                    success: false,
                    message: "Email already exists",
                });

            }

            const hash = await bcrypt.hash(password, 10);

            db.query(
                "INSERT INTO users(username,email,password) VALUES(?,?,?)",
                [username, email, hash],
                (err) => {

                    if (err)
                        return res.json(err);

                    res.json({
                        success: true,
                        message: "Registration Successful",
                    });

                }
            );

        }
    );

});

// ===========================
// LOGIN
// ===========================

app.post("/api/login", (req, res) => {

    const { email, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE email=?",
        [email],
        async (err, result) => {

            if (err) return res.json(err);

            if (result.length == 0) {

                return res.json({
                    success: false,
                    message: "User Not Found",
                });

            }

            const user = result[0];

            const match = await bcrypt.compare(
                password,
                user.password
            );

            if (!match) {

                return res.json({
                    success: false,
                    message: "Incorrect Password",
                });

            }

            req.session.user = {
                id: user.id,
                username: user.username,
                email: user.email,
            };

            res.json({
                success: true,
                message: "Login Successful",
                user: req.session.user,
            });

        }
    );

});

// ===========================
// CHECK LOGIN
// ===========================

app.get("/api/user", (req, res) => {

    if (!req.session.user) {

        return res.json({
            success: false,
        });

    }

    res.json({
        success: true,
        user: req.session.user,
    });

});

// ===========================
// LOGOUT
// ===========================

app.get("/api/logout", (req, res) => {

    req.session.destroy();

    res.json({
        success: true,
        message: "Logged Out",
    });

});
// ===========================
// CREATE POST
// ===========================

app.post("/api/posts", upload.single("image"), (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const user_id = req.session.user.id;
    const content = req.body.content;

    let image = null;

    if (req.file) {
        image = req.file.filename;
    }

    if ((!content || content.trim() === "") && !image) {
        return res.json({
            success: false,
            message: "Post cannot be empty"
        });
    }

    const sql = `
        INSERT INTO posts(user_id, content, image)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [user_id, content, image], (err) => {

        if (err) {
            console.log(err);
            return res.json({
                success: false,
                message: "Error creating post"
            });
        }

        res.json({
            success: true,
            message: "Post created successfully"
        });

    });

});

// ===========================
// GET ALL POSTS
// ===========================

app.get("/api/posts", (req, res) => {

    const sql = `
    SELECT
        posts.id,
        posts.content,
        posts.image,
        posts.created_at,

        users.id AS user_id,
        users.username,
        users.profile_pic,

        (SELECT COUNT(*) FROM likes
        WHERE likes.post_id = posts.id) AS likes,

        (SELECT COUNT(*) FROM comments
        WHERE comments.post_id = posts.id) AS comments

    FROM posts

    INNER JOIN users
    ON posts.user_id = users.id

    ORDER BY posts.created_at DESC
    `;

    db.query(sql, (err, result) => {

        if (err) {
            console.log(err);

            return res.json({
                success: false
            });
        }

        res.json({
            success: true,
            posts: result
        });

    });

});

// ===========================
// GET SINGLE POST
// ===========================

app.get("/api/posts/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
    SELECT
        posts.*,
        users.username,
        users.profile_pic

    FROM posts

    INNER JOIN users

    ON posts.user_id = users.id

    WHERE posts.id = ?
    `;

    db.query(sql, [id], (err, result) => {

        if (err) {
            return res.json(err);
        }

        if (result.length === 0) {

            return res.json({
                success: false,
                message: "Post not found"
            });

        }

        res.json({
            success: true,
            post: result[0]
        });

    });

});

// ===========================
// DELETE POST
// ===========================

app.delete("/api/posts/:id", (req, res) => {

    if (!req.session.user) {

        return res.json({
            success: false,
            message: "Please login"
        });

    }

    const id = req.params.id;

    db.query(
        "SELECT * FROM posts WHERE id=?",
        [id],
        (err, result) => {

            if (err)
                return res.json(err);

            if (result.length == 0) {

                return res.json({
                    success: false,
                    message: "Post not found"
                });

            }

            if (result[0].user_id != req.session.user.id) {

                return res.json({
                    success: false,
                    message: "You can delete only your own posts"
                });

            }

            db.query(
                "DELETE FROM posts WHERE id=?",
                [id],
                (err) => {

                    if (err)
                        return res.json(err);

                    res.json({
                        success: true,
                        message: "Post deleted successfully"
                    });

                }
            );

        }

    );

});

// ===========================
// GET MY POSTS
// ===========================

app.get("/api/my-posts", (req, res) => {

    if (!req.session.user) {

        return res.json({
            success: false
        });

    }

    const sql = `
    SELECT *

    FROM posts

    WHERE user_id=?

    ORDER BY created_at DESC
    `;

    db.query(
        sql,
        [req.session.user.id],
        (err, result) => {

            if (err)
                return res.json(err);

            res.json({
                success: true,
                posts: result
            });

        }
    );

});
// ===========================
// ADD COMMENT
// ===========================

app.post("/api/comments", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const { post_id, comment } = req.body;

    if (!comment || comment.trim() === "") {
        return res.json({
            success: false,
            message: "Comment cannot be empty"
        });
    }

    const sql = `
        INSERT INTO comments(post_id, user_id, comment)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [post_id, req.session.user.id, comment],
        (err) => {

            if (err) {
                console.log(err);
                return res.json({
                    success: false,
                    message: "Failed to add comment"
                });
            }

            res.json({
                success: true,
                message: "Comment added successfully"
            });

        }
    );

});


// ===========================
// GET COMMENTS OF A POST
// ===========================

app.get("/api/comments/:post_id", (req, res) => {

    const post_id = req.params.post_id;

    const sql = `
    SELECT
        comments.id,
        comments.comment,
        comments.created_at,

        users.id AS user_id,
        users.username,
        users.profile_pic

    FROM comments

    INNER JOIN users
    ON comments.user_id = users.id

    WHERE comments.post_id = ?

    ORDER BY comments.created_at ASC
    `;

    db.query(sql, [post_id], (err, result) => {

        if (err) {
            console.log(err);
            return res.json({
                success: false
            });
        }

        res.json({
            success: true,
            comments: result
        });

    });

});


// ===========================
// DELETE COMMENT
// ===========================

app.delete("/api/comments/:id", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const id = req.params.id;

    db.query(
        "SELECT * FROM comments WHERE id=?",
        [id],
        (err, result) => {

            if (err)
                return res.json(err);

            if (result.length === 0) {

                return res.json({
                    success: false,
                    message: "Comment not found"
                });

            }

            if (result[0].user_id != req.session.user.id) {

                return res.json({
                    success: false,
                    message: "You can delete only your own comments"
                });

            }

            db.query(
                "DELETE FROM comments WHERE id=?",
                [id],
                (err) => {

                    if (err)
                        return res.json(err);

                    res.json({
                        success: true,
                        message: "Comment deleted successfully"
                    });

                }
            );

        }
    );

});


// ===========================
// GET COMMENT COUNT
// ===========================

app.get("/api/comments-count/:post_id", (req, res) => {

    const post_id = req.params.post_id;

    db.query(
        "SELECT COUNT(*) AS total FROM comments WHERE post_id=?",
        [post_id],
        (err, result) => {

            if (err)
                return res.json(err);

            res.json({
                success: true,
                total: result[0].total
            });

        }
    );

});
// ===========================
// LIKE A POST
// ===========================

app.post("/api/like", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const { post_id } = req.body;
    const user_id = req.session.user.id;

    db.query(
        "SELECT * FROM likes WHERE post_id=? AND user_id=?",
        [post_id, user_id],
        (err, result) => {

            if (err) return res.json(err);

            if (result.length > 0) {

                return res.json({
                    success: false,
                    message: "Already liked"
                });

            }

            db.query(
                "INSERT INTO likes(post_id,user_id) VALUES(?,?)",
                [post_id, user_id],
                (err) => {

                    if (err) return res.json(err);

                    res.json({
                        success: true,
                        message: "Post liked"
                    });

                }
            );

        }
    );

});

// ===========================
// UNLIKE A POST
// ===========================

app.delete("/api/unlike/:post_id", (req, res) => {

    if (!req.session.user) {

        return res.json({
            success: false,
            message: "Please login first"
        });

    }

    const post_id = req.params.post_id;
    const user_id = req.session.user.id;

    db.query(
        "DELETE FROM likes WHERE post_id=? AND user_id=?",
        [post_id, user_id],
        (err) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                message: "Post unliked"
            });

        }
    );

});

// ===========================
// TOTAL LIKES OF A POST
// ===========================

app.get("/api/likes/:post_id", (req, res) => {

    const post_id = req.params.post_id;

    db.query(
        "SELECT COUNT(*) AS total FROM likes WHERE post_id=?",
        [post_id],
        (err, result) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                likes: result[0].total
            });

        }
    );

});

// ===========================
// CHECK USER LIKED POST
// ===========================

app.get("/api/isliked/:post_id", (req, res) => {

    if (!req.session.user) {

        return res.json({
            success: false
        });

    }

    const post_id = req.params.post_id;
    const user_id = req.session.user.id;

    db.query(
        "SELECT * FROM likes WHERE post_id=? AND user_id=?",
        [post_id, user_id],
        (err, result) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                liked: result.length > 0
            });

        }
    );

});
// ===========================
// FOLLOW USER
// ===========================

app.post("/api/follow", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const follower_id = req.session.user.id;
    const following_id = req.body.following_id;

    if (follower_id == following_id) {
        return res.json({
            success: false,
            message: "You cannot follow yourself"
        });
    }

    db.query(
        "SELECT * FROM followers WHERE follower_id=? AND following_id=?",
        [follower_id, following_id],
        (err, result) => {

            if (err) return res.json(err);

            if (result.length > 0) {
                return res.json({
                    success: false,
                    message: "Already following"
                });
            }

            db.query(
                "INSERT INTO followers(follower_id,following_id) VALUES(?,?)",
                [follower_id, following_id],
                (err) => {

                    if (err) return res.json(err);

                    res.json({
                        success: true,
                        message: "User followed successfully"
                    });

                }
            );

        }
    );

});


// ===========================
// UNFOLLOW USER
// ===========================

app.delete("/api/unfollow/:id", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const follower_id = req.session.user.id;
    const following_id = req.params.id;

    db.query(
        "DELETE FROM followers WHERE follower_id=? AND following_id=?",
        [follower_id, following_id],
        (err) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                message: "User unfollowed"
            });

        }
    );

});


// ===========================
// FOLLOWERS COUNT
// ===========================

app.get("/api/followers/:id", (req, res) => {

    const id = req.params.id;

    db.query(
        "SELECT COUNT(*) AS total FROM followers WHERE following_id=?",
        [id],
        (err, result) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                followers: result[0].total
            });

        }
    );

});


// ===========================
// FOLLOWING COUNT
// ===========================

app.get("/api/following/:id", (req, res) => {

    const id = req.params.id;

    db.query(
        "SELECT COUNT(*) AS total FROM followers WHERE follower_id=?",
        [id],
        (err, result) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                following: result[0].total
            });

        }
    );

});


// ===========================
// CHECK FOLLOWING STATUS
// ===========================

app.get("/api/isfollowing/:id", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false
        });
    }

    const follower_id = req.session.user.id;
    const following_id = req.params.id;

    db.query(
        "SELECT * FROM followers WHERE follower_id=? AND following_id=?",
        [follower_id, following_id],
        (err, result) => {

            if (err) return res.json(err);

            res.json({
                success: true,
                following: result.length > 0
            });

        }
    );

});


// ===========================
// GET FOLLOWERS LIST
// ===========================

app.get("/api/followers-list/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
    SELECT users.id,
           users.username,
           users.profile_pic
    FROM followers
    INNER JOIN users
    ON followers.follower_id = users.id
    WHERE followers.following_id = ?
    `;

    db.query(sql, [id], (err, result) => {

        if (err) return res.json(err);

        res.json({
            success: true,
            followers: result
        });

    });

});


// ===========================
// GET FOLLOWING LIST
// ===========================

app.get("/api/following-list/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
    SELECT users.id,
           users.username,
           users.profile_pic
    FROM followers
    INNER JOIN users
    ON followers.following_id = users.id
    WHERE followers.follower_id = ?
    `;

    db.query(sql, [id], (err, result) => {

        if (err) return res.json(err);

        res.json({
            success: true,
            following: result
        });

    });

});
// ===========================
// GET ALL USERS
// ===========================

app.get("/api/users", (req, res) => {

    const sql = `
    SELECT
        id,
        username,
        bio,
        profile_pic
    FROM users
    ORDER BY username ASC
    `;

    db.query(sql, (err, result) => {

        if (err) {
            return res.json({
                success: false,
                error: err
            });
        }

        res.json({
            success: true,
            users: result
        });

    });

});


// ===========================
// GET USER PROFILE
// ===========================

app.get("/api/profile/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
    SELECT
        id,
        username,
        email,
        bio,
        profile_pic,
        created_at
    FROM users
    WHERE id = ?
    `;

    db.query(sql, [id], (err, result) => {

        if (err) return res.json(err);

        if (result.length === 0) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            profile: result[0]
        });

    });

});


// ===========================
// UPDATE PROFILE
// ===========================

app.put("/api/profile", (req, res) => {

    if (!req.session.user) {
        return res.json({
            success: false,
            message: "Please login first"
        });
    }

    const { username, bio } = req.body;

    db.query(
        "UPDATE users SET username=?, bio=? WHERE id=?",
        [
            username,
            bio,
            req.session.user.id
        ],
        (err) => {

            if (err)
                return res.json(err);

            req.session.user.username = username;

            res.json({
                success: true,
                message: "Profile updated successfully"
            });

        }
    );

});


// ===========================
// UPLOAD PROFILE PICTURE
// ===========================

app.post(
    "/api/profile-picture",
    upload.single("profile_pic"),
    (req, res) => {

        if (!req.session.user) {

            return res.json({
                success: false,
                message: "Please login first"
            });

        }

        if (!req.file) {

            return res.json({
                success: false,
                message: "No image selected"
            });

        }

        db.query(
            "UPDATE users SET profile_pic=? WHERE id=?",
            [
                req.file.filename,
                req.session.user.id
            ],
            (err) => {

                if (err)
                    return res.json(err);

                res.json({
                    success: true,
                    filename: req.file.filename,
                    message: "Profile picture updated"
                });

            }
        );

    }
);


// ===========================
// SEARCH USERS
// ===========================

app.get("/api/search", (req, res) => {

    const keyword = req.query.q;

    db.query(
        "SELECT id, username, profile_pic FROM users WHERE username LIKE ?",
        [`%${keyword}%`],
        (err, result) => {

            if (err)
                return res.json(err);

            res.json({
                success: true,
                users: result
            });

        }
    );

});


// ===========================
// SERVER
// ===========================

const PORT = 3000;

app.listen(PORT, () => {

    console.log("--------------------------------");
    console.log("Mini Social Media Server Started");
    console.log("http://localhost:3000");
    console.log("--------------------------------");

});
