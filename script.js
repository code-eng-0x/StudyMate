// ===============================
// TASKS
// ===============================

const tasks = document.querySelectorAll(".task");
const taskCount = document.getElementById("taskCount");

tasks.forEach(function(task) {

    task.addEventListener("change", function() {

        let completed = 0;

        tasks.forEach(function(task) {

            if (task.checked) {
                completed++;
            }

        });

        if (taskCount) {
            taskCount.textContent = completed + "/" + tasks.length;
        }

    });

});


// ===============================
// SYLLABUS
// ===============================

const syllabus = document.querySelectorAll(".syllabus");
const syllabusProgress = document.getElementById("syllabusProgress");

syllabus.forEach(function(unit) {

    unit.addEventListener("change", function() {

        let completed = 0;

        syllabus.forEach(function(unit) {

            if (unit.checked) {
                completed++;
            }

        });

        let progress = (completed / syllabus.length) * 100;

        if (syllabusProgress) {
            syllabusProgress.textContent = progress + "%";
        }

    });

});


// ===============================
// FREE PERIOD
// ===============================

const freePeriod = document.getElementById("freePeriod");

if (freePeriod) {
    freePeriod.textContent = "11:00 AM - You have 1 hour free!";
}


// ===============================
// DSA
// ===============================

const dsaButton = document.getElementById("dsaButton");
const dsaCountSkill = document.getElementById("dsaCountSkill");

if (dsaButton && dsaCountSkill) {

    dsaButton.addEventListener("click", function() {

        let count = Number(dsaCountSkill.textContent);

        count++;

        dsaCountSkill.textContent = count;

    });

}


// ===============================
// REGISTER
// ===============================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const name =
            document.getElementById("registerName").value;

        const email =
            document.getElementById("registerEmail").value;

        const password =
            document.getElementById("registerPassword").value;

        const semester =
            document.getElementById("semester").value;

        localStorage.setItem("name", name);
        localStorage.setItem("email", email);
        localStorage.setItem("password", password);
        localStorage.setItem("semester", semester);

        alert("Registration successful!");

        window.location.href = "login.html";

    });

}


// ===============================
// LOGIN
// ===============================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const email =
            document.getElementById("loginEmail").value;

        const password =
            document.getElementById("loginPassword").value;

        const savedEmail =
            localStorage.getItem("email");

        const savedPassword =
            localStorage.getItem("password");

        if (email === savedEmail && password === savedPassword) {

            localStorage.setItem("loggedIn", "true");

            window.location.href = "index.html";

        } else {

            alert("Invalid email or password!");

        }

    });

}


// ===============================
// LOGOUT
// ===============================

const logout = document.getElementById("logout");

if (logout) {

    logout.addEventListener("click", function(event) {

        event.preventDefault();

        localStorage.removeItem("loggedIn");

        window.location.href = "login.html";

    });

}
// ===============================
// SIDEBAR TOGGLE
// ===============================

const menuButton = document.getElementById("menuButton");
const sidebar = document.querySelector("aside");
const main = document.querySelector("main");

if (menuButton && sidebar && main) {

    menuButton.addEventListener("click", function() {

        sidebar.classList.toggle("closed");
        main.classList.toggle("expanded");
        menuButton.classList.toggle("closed");

    });

}



