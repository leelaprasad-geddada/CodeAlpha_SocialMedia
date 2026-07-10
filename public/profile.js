
// ===========================
// GET PROFILE ID FROM URL
// ===========================

const urlParams = new URLSearchParams(window.location.search);
const userId = urlParams.get("id");

// If no ID, assume current user
let profileId = userId || "me";


// ===========================
// LOAD PROFILE
// ===========================

async function loadProfile() {

    let url = profileId === "me"
        ? "/api/user"
        : `/api/profile/${profileId}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data.success && profileId !== "me") {
        alert("User not found");
        return;
    }

    const user = profileId === "me" ? data.user : data.profile;

    document.getElementById("profileUsername").innerText = user.username;
    document.getElementById("bio").value = user.bio || "";
    document.getElementById("profilePic").src = "/uploads/" + user.profile_pic;

    loadMyPosts(user.id || userId);
    loadFollowers(user.id || userId);
    loadFollowing(user.id || userId);
}

loadProfile();


// ===========================
// SAVE PROFILE
// ===========================

document.getElementById("saveProfileBtn").addEventListener("click", async () => {

    const bio = document.getElementById("bio").value;
    const username = document.getElementById("profileUsername").innerText;

    const res = await fetch("/api/profile", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            username,
            bio
        })
    });

    const data = await res.json();
    alert(data.message);
});


// ===========================
// UPLOAD PROFILE PICTURE
// ===========================

document.getElementById("uploadBtn").addEventListener("click", async () => {

    const file = document.getElementById("profileImageInput").files[0];

    if (!file) {
        alert("Select image first");
        return;
    }

    const formData = new FormData();
    formData.append("profile_pic", file);

    const res = await fetch("/api/profile-picture", {
        method: "POST",
        body: formData
    });

    const data = await res.json();

    alert(data.message);

    loadProfile();
});


// ===========================
// LOAD MY POSTS
// ===========================

async function loadMyPosts(id) {

    const res = await fetch(`/api/posts`);
    const data = await res.json();

    const container = document.getElementById("myPostsContainer");
    container.innerHTML = "";

    data.posts
        .filter(p => p.user_id == id)
        .forEach(post => {

            const div = document.createElement("div");
            div.className = "post";

            div.innerHTML = `
                <p>${post.content}</p>
                ${post.image ? `<img src="/uploads/${post.image}" width="100%">` : ""}
            `;

            container.appendChild(div);
        });
}


// ===========================
// FOLLOWERS COUNT
// ===========================

async function loadFollowers(id) {

    const res = await fetch(`/api/followers/${id}`);
    const data = await res.json();

    document.getElementById("followers").innerText = data.followers;
}


// ===========================
// FOLLOWING COUNT
// ===========================

async function loadFollowing(id) {

    const res = await fetch(`/api/following/${id}`);
    const data = await res.json();

    document.getElementById("following").innerText = data.following;
}
