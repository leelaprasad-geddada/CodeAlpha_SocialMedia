
// ===========================
// CHECK LOGIN
// ===========================

async function checkUser() {
    const res = await fetch("/api/user");
    const data = await res.json();

    if (!data.success) {
        window.location.href = "login.html";
    } else {
        document.getElementById("username").innerText = data.user.username;
    }
}

checkUser();


// ===========================
// LOGOUT
// ===========================

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await fetch("/api/logout");
    window.location.href = "login.html";
});


// ===========================
// CREATE POST
// ===========================

document.getElementById("postBtn").addEventListener("click", async () => {

    const content = document.getElementById("postContent").value;
    const image = document.getElementById("postImage").files[0];

    const formData = new FormData();

    formData.append("content", content);
    if (image) {
        formData.append("image", image);
    }

    const res = await fetch("/api/posts", {
        method: "POST",
        body: formData
    });

    const data = await res.json();

    alert(data.message);

    loadPosts();
});


// ===========================
// LOAD POSTS
// ===========================

async function loadPosts() {

    const res = await fetch("/api/posts");
    const data = await res.json();

    const container = document.getElementById("postsContainer");
    container.innerHTML = "";

    data.posts.forEach(post => {

        const template = document.getElementById("postTemplate");
        const clone = template.content.cloneNode(true);

        clone.querySelector(".post-username").innerText = post.username;
        clone.querySelector(".post-content").innerText = post.content;
        clone.querySelector(".likesCount").innerText = `❤️ ${post.likes} Likes`;
        clone.querySelector(".commentsCount").innerText = `💬 ${post.comments} Comments`;

        if (post.image) {
            const img = clone.querySelector(".post-image");
            img.src = "/uploads/" + post.image;
            img.style.display = "block";
        }

        // LIKE BUTTON
        clone.querySelector(".likeBtn").addEventListener("click", async () => {

            await fetch("/api/like", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ post_id: post.id })
            });

            loadPosts();
        });

        // COMMENT BUTTON
        clone.querySelector(".sendCommentBtn").addEventListener("click", async (e) => {

            const input = e.target.parentElement.querySelector(".commentInput");

            await fetch("/api/comments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    post_id: post.id,
                    comment: input.value
                })
            });

            input.value = "";
            loadPosts();
        });

        container.appendChild(clone);
    });
}

loadPosts();

// ===========================
// DELETE POST (optional - if user owns post)
// ===========================

async function deletePost(postId) {

    await fetch(`/api/posts/${postId}`, {
        method: "DELETE"
    });

    loadPosts();
}


// ===========================
// SEARCH USERS
// ===========================

document.getElementById("searchUser").addEventListener("input", async (e) => {

    const query = e.target.value;

    if (query.length < 1) return;

    const res = await fetch(`/api/search?q=${query}`);
    const data = await res.json();

    const list = document.getElementById("usersList");
    list.innerHTML = "";

    data.users.forEach(user => {

        const div = document.createElement("div");
        div.className = "user-item";

        div.innerHTML = `
            <p><b>${user.username}</b></p>
            <button onclick="followUser(${user.id})">Follow</button>
        `;

        list.appendChild(div);
    });
});


// ===========================
// FOLLOW USER
// ===========================

async function followUser(id) {

    await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            following_id: id
        })
    });

    alert("Followed successfully");
}


// ===========================
// LOAD USERS (initial sidebar)
// ===========================

async function loadUsers() {

    const res = await fetch("/api/users");
    const data = await res.json();

    const list = document.getElementById("usersList");
    list.innerHTML = "";

    data.users.forEach(user => {

        const div = document.createElement("div");
        div.className = "user-item";

        div.innerHTML = `
            <p><b>${user.username}</b></p>
            <button onclick="followUser(${user.id})">Follow</button>
        `;

        list.appendChild(div);
    });
}

loadUsers();


// ===========================
// COMMENT DELETE (optional helper)
// ===========================

async function deleteComment(id) {

    await fetch(`/api/comments/${id}`, {
        method: "DELETE"
    });

    loadPosts();
}

