document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const message = document.getElementById("message");

    // Check password match
    if (password !== confirmPassword) {
        message.style.color = "red";
        message.innerText = "Passwords do not match";
        return;
    }

    try {
        const res = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        const data = await res.json();

        if (data.success) {
            message.style.color = "green";
            message.innerText = "Registration successful... Redirecting";

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1000);

        } else {
            message.style.color = "red";
            message.innerText = data.message;
        }

    } catch (error) {
        message.style.color = "red";
        message.innerText = "Server error";
    }
});
