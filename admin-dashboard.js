import { db }
from "./firebase-config.js";

import {
collection,
getDocs
}
from
"https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

loadStats();

async function loadStats(){

const users =
await getDocs(
collection(db,"users")
);

const courses =
await getDocs(
collection(db,"courses")
);

const materials =
await getDocs(
collection(db,"materials")
);

const assignments =
await getDocs(
collection(db,"assignments")
);

const warnings =
await getDocs(
collection(db,"attendanceWarnings")
);

const submissions =
await getDocs(
collection(db,"submissions")
);

document.getElementById(
"studentsCount"
).innerText =
users.size;

document.getElementById(
"coursesCount"
).innerText =
courses.size;

document.getElementById(
"materialsCount"
).innerText =
materials.size;

document.getElementById(
"assignmentsCount"
).innerText =
assignments.size;

document.getElementById(
"warningsCount"
).innerText =
warnings.size;

document.getElementById(
"submissionsCount"
).innerText =
submissions.size;

}