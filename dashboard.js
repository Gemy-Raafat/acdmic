const notificationBtn =
document.getElementById(
"notificationBtn"
);

const notificationsPanel =
document.getElementById(
"notificationsPanel"
);
notificationBtn
.addEventListener(
"click",
()=>{

notificationsPanel
.classList
.toggle("hidden");

}
);

import { auth, db } from "./firebase-config.js";
import { uploadToCloudinary } from "./cloudinary-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  setDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

let currentUser = null;
let currentUserData = null;
let coursesCache = [];

const logoutBtn = document.getElementById("logoutBtn");
const studentInfo = document.getElementById("studentInfo");
const studentWelcome = document.getElementById("studentWelcome");
const pageTitle = document.getElementById("pageTitle");

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUser = user;

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));

    if (!userSnap.exists()) {
      alert("User data not found in Firestore.");
      window.location.href = "index.html";
      return;
    }

    currentUserData = userSnap.data();

    if (currentUserData.role === "admin") {
      window.location.href = "admin.html";
      return;
    }

    refreshStudentText();

    await loadCourses();
    await loadNotifications();
    showSection("homeSection", "Timeline", "homeBtn");

  } catch (error) {
    console.error(error);
    alert("Error loading user data: " + error.message);
  }
});

function refreshStudentText() {
  studentInfo.textContent = `${currentUserData.studentId || ""} - ${currentUserData.name || ""}`;
  studentWelcome.textContent = `${currentUserData.name || ""} • ${currentUserData.studentId || ""} • ${currentUserData.program || ""}`;
}

async function uploadFile(file, folder) {
  const uploaded = await uploadToCloudinary(file, `codetech/${folder}`);
  return {
    url: uploaded.url,
    path: uploaded.path
  };
}

function hideAllSections() {
  [
    "homeSection",
    "coursesSection",
    "materialsSection",
    "profileSection",
    "attendanceSection",
    "assignmentsSection",
    "resultsSection",
    "timetableSection"
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
}

function setActive(btnId) {
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.remove("active"));
  const btn = document.getElementById(btnId);
  if (btn) btn.classList.add("active");
}

function showSection(sectionId, title, btnId) {
  hideAllSections();
  pageTitle.textContent = title;
  document.getElementById(sectionId).classList.remove("hidden");
  setActive(btnId);
}

document.getElementById("homeBtn").addEventListener("click", () => {
  showSection("homeSection", "Timeline", "homeBtn");
});

document.getElementById("coursesBtn").addEventListener("click", async () => {
  showSection("coursesSection", "Courses", "coursesBtn");
  await loadCourses();
});

document.getElementById("profileBtn").addEventListener("click", () => {
  showSection("profileSection", "Profile", "profileBtn");
  loadProfile();
});

document.getElementById("attendanceBtn").addEventListener("click", async () => {
  showSection("attendanceSection", "Attendance Warnings", "attendanceBtn");
  await loadAttendanceWarnings();
});

document.getElementById("assignmentsBtn").addEventListener("click", async () => {
  showSection("assignmentsSection", "Assignments", "assignmentsBtn");
  await loadAssignments();
});

document.getElementById("resultsBtn").addEventListener("click", async () => {
  showSection("resultsSection", "My Results", "resultsBtn");
  await loadResults();
});

document.getElementById("timetableBtn").addEventListener("click", async () => {
  showSection("timetableSection", "Timetables", "timetableBtn");
  await loadTimetable();
});

document.getElementById("backToCoursesBtn").addEventListener("click", async () => {
  showSection("coursesSection", "Courses", "coursesBtn");
  await loadCourses();
});

/* Courses */

async function loadCourses() {
  const container = document.getElementById("coursesContainer");

  container.innerHTML = `
    <div class="card">
      <p class="muted">Loading courses...</p>
    </div>
  `;

  try {
    const snap = await getDocs(collection(db, "courses"));

    coursesCache = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));

    if (coursesCache.length === 0) {
      container.innerHTML = `
        <div class="card">
          <p class="muted">No courses available yet.</p>
          <p class="muted">شغل ملف seedCourses.js لإضافة المواد.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = coursesCache.map((course) => `
      <div class="course-card">
        ${
          course.imageUrl
            ? `<img src="${course.imageUrl}" alt="${course.title}">`
            : `<div class="course-img">Code Tech</div>`
        }

        <div class="course-body">
          <h3>${course.title}</h3>
          <p class="muted">${course.description || ""}</p>
          <br />
          <button data-view-materials="${course.id}">View Materials</button>
        </div>
      </div>
    `).join("");

    document.querySelectorAll("[data-view-materials]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await showMaterials(btn.dataset.viewMaterials);
      });
    });

  } catch (error) {
    console.error(error);
    container.innerHTML = `
      <div class="card">
        <div class="warning-msg">Error loading courses: ${error.message}</div>
      </div>
    `;
  }
}

async function showMaterials(courseId) {
  showSection("materialsSection", "Materials", "coursesBtn");

  const course = coursesCache.find((c) => c.id === courseId);
  document.getElementById("materialsTitle").textContent = course ? course.title : "Materials";

  const container = document.getElementById("materialsContainer");
  container.innerHTML = `<p class="muted">Loading materials...</p>`;

  try {
    const q = query(collection(db, "materials"), where("courseId", "==", courseId));
    const snap = await getDocs(q);

    const materials = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));

    materials.sort((a, b) => (a.week || 0) - (b.week || 0));

    if (materials.length === 0) {
      container.innerHTML = `<p class="muted">No materials for this course yet.</p>`;
      return;
    }

    container.innerHTML = materials.map((m) => `
      <div class="item">
        <div class="item-title">
          Week ${m.week} - ${m.title}
          <span class="badge">${m.type}</span>
        </div>

        <p class="muted">Released on ${m.releaseDate || ""}</p>
        <a class="link" href="${m.fileUrl}" target="_blank">Open file</a>
      </div>
    `).join("");

  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="warning-msg">${error.message}</div>`;
  }
}

/* Profile */

function loadProfile() {
  const headerAvatar =
document.getElementById("headerAvatar");

if(headerAvatar){

headerAvatar.src =
currentUserData.avatarUrl ||
`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUserData.name)}`;

}
  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUserData.name || "Code Tech")}&background=0b7f73&color=fff`;

  document.getElementById("profileAvatar").src = currentUserData.avatarUrl || defaultAvatar;
  document.getElementById("profileNameText").textContent = currentUserData.name || "";
  document.getElementById("profileIdText").textContent = `Academic ID: ${currentUserData.studentId || ""}`;
  document.getElementById("profileEmailText").textContent = currentUser.email;

  document.getElementById("profileName").value = currentUserData.name || "";
  document.getElementById("profilePhone").value = currentUserData.phone || "";
}

document.getElementById("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const saveBtn = e.target.querySelector("button[type='submit']");
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    let avatarUrl = currentUserData.avatarUrl || "";

    const file = document.getElementById("profileImageFile").files[0];

    if (file) {
      const uploaded = await uploadFile(file, "profiles");
      avatarUrl = uploaded.url;
    }

    const newName = document.getElementById("profileName").value.trim();
    const newPhone = document.getElementById("profilePhone").value.trim();

    await updateDoc(doc(db, "users", currentUser.uid), {
      name: newName,
      phone: newPhone,
      avatarUrl
    });

    const newSnap = await getDoc(doc(db, "users", currentUser.uid));
    currentUserData = newSnap.data();

    refreshStudentText();
    loadProfile();

    alert("تم حفظ البروفايل بنجاح");

  } catch (error) {
    console.error(error);
    alert("حصل خطأ أثناء الحفظ: " + error.message);

  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Profile";
  }
});

/* Attendance */

async function loadAttendanceWarnings() {
  const container = document.getElementById("attendanceContainer");
  container.innerHTML = `<div class="card"><p class="muted">Loading...</p></div>`;

  try {
    const q = query(
      collection(db, "attendanceWarnings"),
      where("studentId", "==", currentUserData.studentId)
    );

    const snap = await getDocs(q);

    const warnings = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));

    if (warnings.length === 0) {
      container.innerHTML = `
        <div class="card">
          <h2>No Notices on Record</h2>
          <p class="muted">There are no attendance warnings recorded for your account at this time.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = warnings.map((w) => `
      <div class="card notice-card">
        <h2>${w.title}</h2>
        <p class="muted">Course: ${w.course}</p>
        <p>${w.message}</p>
      </div>
    `).join("");

  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="card"><div class="warning-msg">${error.message}</div></div>`;
  }
}

/* Assignments */

async function loadAssignments() {
  const container = document.getElementById("assignmentsContainer");
  container.innerHTML = `<p class="muted">Loading assignments...</p>`;

  try {
    if (coursesCache.length === 0) {
      await loadCourses();
       loadAnnouncements();
    }
   

    const snap = await getDocs(collection(db, "assignments"));

    const assignments = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));

    if (assignments.length === 0) {
      container.innerHTML = `<p class="muted">No assignments yet.</p>`;
      return;
    }

    let html = "";

    for (const a of assignments) {
      const course = coursesCache.find((c) => c.id === a.courseId);
      const expired = new Date() > new Date(a.deadline);

      const submissionId = `${a.id}_${currentUser.uid}`;
      const submissionSnap = await getDoc(doc(db, "submissions", submissionId));

      const submitted = submissionSnap.exists();
      const submission = submitted ? submissionSnap.data() : null;

      html += `
        <div class="item">
          <div class="item-title">${a.title}</div>

          <p class="muted">
            Course: ${course ? course.title : "Unknown"} |
            Released: ${a.releaseDate || ""} |
            Deadline: ${a.deadline || ""}
          </p>

          <span class="badge ${expired ? "badge-red" : "badge-green"}">
            ${expired ? "Deadline Closed" : "Open"}
          </span>

          <p style="margin-top:10px">${a.description || ""}</p>

          <a class="link" href="${a.fileUrl}" target="_blank">Open assignment file</a>

          <hr />

          ${
            submitted
              ? `
                <p class="badge badge-green">Submitted</p>
                <p class="muted">Your submission:</p>
                <a class="link" href="${submission.submissionUrl || submission.submissionLink}" target="_blank">Open submitted file</a>
                <p style="margin-top:10px"><strong>Grade:</strong> ${submission.grade ?? "Not graded yet"}</p>
              `
              : expired
                ? `<p class="badge badge-red">الديدلاين خلص، مينفعش ترفع الأسايمنت</p>`
                : `
                  <label>Upload your solution file optional</label>
                  <input id="submission-file-${a.id}" type="file" />

                  <label>Or paste Google Drive link</label>
                  <input id="submission-link-${a.id}" placeholder="https://drive.google.com/..." />

                  <button data-submit-assignment="${a.id}">Submit Assignment</button>
                `
          }
        </div>
      `;
    }

    container.innerHTML = html;

    document.querySelectorAll("[data-submit-assignment]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await submitAssignment(btn.dataset.submitAssignment);
      });
    });

  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="warning-msg">${error.message}</div>`;
  }
}

async function submitAssignment(assignmentId) {
  try {
    const assignmentSnap = await getDoc(doc(db, "assignments", assignmentId));

    if (!assignmentSnap.exists()) {
      alert("Assignment not found");
      return;
    }

    const assignment = assignmentSnap.data();

    if (new Date() > new Date(assignment.deadline)) {
      alert("الديدلاين خلص، مينفعش ترفع الأسايمنت");
      await loadAssignments();
      return;
    }

    const fileInput = document.getElementById(`submission-file-${assignmentId}`);
    const linkInput = document.getElementById(`submission-link-${assignmentId}`);

    const file = fileInput.files[0];
    const link = linkInput.value.trim();

    let submissionUrl = "";
    let storagePath = "";

    if (file) {
      const uploaded = await uploadFile(file, "submissions");
      submissionUrl = uploaded.url;
      storagePath = uploaded.path;
    } else if (link) {
      submissionUrl = link;
    } else {
      alert("ارفع ملف أو حط لينك التسليم");
      return;
    }

    const submissionId = `${assignmentId}_${currentUser.uid}`;

    await setDoc(doc(db, "submissions", submissionId), {
      assignmentId,
      assignmentTitle: assignment.title,
      studentUid: currentUser.uid,
      studentId: currentUserData.studentId,
      studentName: currentUserData.name,
      submissionUrl,
      submissionLink: submissionUrl,
      storagePath,
      grade: null,
      submittedAt: serverTimestamp()
    });

    alert("تم تسليم الأسايمنت بنجاح");
    await loadAssignments();

  } catch (error) {
    console.error(error);
    alert("حصل خطأ أثناء التسليم: " + error.message);
  }
}

/* Results */

async function loadResults(){

const container =
document.getElementById("resultsContainer");

const gradeRef =
doc(
db,
"grades",
currentUserData.studentId
);

const gradeSnap =
await getDoc(gradeRef);

if(!gradeSnap.exists()){

container.innerHTML = `
<div class="card">
No Grades Yet
</div>
`;

return;
}

const g = gradeSnap.data();

container.innerHTML = `

<div class="item">
<h3>Computer Basic</h3>
<p>${g.computerBasic || 0}</p>
</div>

<div class="item">
<h3>FrontEnd Developer</h3>
<p>${g.frontend || 0}</p>
</div>

<div class="item">
<h3>Network Programming</h3>
<p>${g.network || 0}</p>
</div>

<div class="item">
<h3>CCNA 1</h3>
<p>${g.ccna || 0}</p>
</div>

<div class="item">
<h3>Analysis and ICDL</h3>
<p>${g.analysis || 0}</p>
</div>

`;

}

/* Timetable */

async function loadTimetable() {
  const container = document.getElementById("timetableContainer");
  container.innerHTML = `<p class="muted">Loading timetable...</p>`;

  try {
    const snap = await getDocs(collection(db, "timetable"));

    const sessions = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));

    if (sessions.length === 0) {
      container.innerHTML = `<p class="muted">No timetable available yet.</p>`;
      return;
    }

    const days = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];

    sessions.sort((a, b) => {
      const dayDiff = days.indexOf(a.day) - days.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return (a.start || "").localeCompare(b.start || "");
    });

    let html = `
      <div class="table-wrap">
        <table class="timetable">
          <thead>
            <tr>
              <th>Day</th>
              <th>Sessions</th>
            </tr>
          </thead>
          <tbody>
    `;

    days.forEach((day) => {
      const daySessions = sessions.filter((s) => s.day === day);

      html += `
        <tr>
          <td class="day-cell">${day}</td>
          <td>
            ${
              daySessions.length === 0
                ? `<span class="muted">No sessions</span>`
                : daySessions.map((s) => `
                  <div class="session-box">
                    <strong>${s.subject}</strong><br>
                    ${s.start} - ${s.end}<br>
                    ${s.type} | Room: ${s.room || "-"}<br>
                    ${s.instructor || ""}
                  </div>
                `).join("<br>")
            }
          </td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;

  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="warning-msg">${error.message}</div>`;
  }
}
async function loadAnnouncements(){

const container =
document.getElementById(
"announcementsContainer"
);

if(!container) return;

const snap =
await getDocs(
collection(
db,
"announcements"
)
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

container.innerHTML=
`
<div class="muted">
No announcements yet
</div>
`;

return;

}

container.innerHTML=
data.map(item=>`

<div class="item">

<h3>
${item.title}
</h3>

<p>
${item.message}
</p>

</div>

`).join("");

}

async function loadNotifications(){

const container =
document.getElementById(
"notificationsContainer"
);

if(!container)
return;

const snap =
await getDocs(
collection(
db,
"notifications"
)
);

const data =
snap.docs.map(doc=>({

id:doc.id,

...doc.data()

}));

if(data.length===0){

container.innerHTML=
`
No Notifications
`;

return;

}

container.innerHTML=
data.map(item=>`

<div class="notification-item">

<h4>
${item.title}
</h4>

<p>
${item.message}
</p>

</div>

`).join("");

}