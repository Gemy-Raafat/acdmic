import { auth, db } from "./firebase-config.js";
import { uploadToCloudinary } from "./cloudinary-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  deleteDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

let coursesCache = [];

const adminEmail = document.getElementById("adminEmail");
const logoutBtn = document.getElementById("logoutBtn");
const refreshBtn = document.getElementById("refreshBtn");

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

refreshBtn.addEventListener("click", loadAllData);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));

    if (!userSnap.exists() || userSnap.data().role !== "admin") {
      alert("هذه الصفحة للأدمن فقط");
      window.location.href = "dashboard.html";
      return;
    }

    adminEmail.textContent = user.email;
    await loadAllData();

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function uploadFile(file, folder) {
  const uploaded = await uploadToCloudinary(file, `codetech/${folder}`);
  return {
    url: uploaded.url,
    path: uploaded.path
  };
}

async function getFileOrUrl(file, urlValue, folder) {
  if (file) {
    return await uploadFile(file, folder);
  }

  if (urlValue && urlValue.trim()) {
    return {
      url: urlValue.trim(),
      path: ""
    };
  }

  throw new Error("لازم ترفع ملف أو تحط لينك");
}

async function loadAllData() {
  await loadCourses();
  await loadMaterials();
  await loadAssignments();
  await loadTimetable();
  await loadWarnings();
  await loadSubmissions();
}

/* Courses */

document.getElementById("courseForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    await addDoc(collection(db, "courses"), {
      title: document.getElementById("courseTitle").value.trim(),
      description: document.getElementById("courseDesc").value.trim(),
      imageUrl: document.getElementById("courseImage").value.trim(),
      createdAt: serverTimestamp()
    });

    e.target.reset();
    await loadCourses();
    alert("Course added");

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function loadCourses() {
  const snap = await getDocs(collection(db, "courses"));

  coursesCache = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  const materialCourse = document.getElementById("materialCourse");
  const assignmentCourse = document.getElementById("assignmentCourse");

  materialCourse.innerHTML = "";
  assignmentCourse.innerHTML = "";

  coursesCache.forEach((course) => {
    materialCourse.innerHTML += `<option value="${course.id}">${course.title}</option>`;
    assignmentCourse.innerHTML += `<option value="${course.id}">${course.title}</option>`;
  });

  const coursesList = document.getElementById("coursesList");

  if (coursesCache.length === 0) {
    coursesList.innerHTML = `<p class="muted">No courses yet.</p>`;
    return;
  }

  coursesList.innerHTML = coursesCache.map((course) => `
    <div class="item">
      <div class="item-title">${course.title}</div>
      <p class="muted">${course.description || ""}</p>

      <div class="small-actions">
        <button class="btn-blue" data-edit-course="${course.id}">Edit</button>
        <button class="btn-danger" data-delete-course="${course.id}">Delete</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-edit-course]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const course = coursesCache.find((c) => c.id === btn.dataset.editCourse);

      const newTitle = prompt("Course title:", course.title);
      if (!newTitle) return;

      const newDesc = prompt("Description:", course.description || "");

      await updateDoc(doc(db, "courses", course.id), {
        title: newTitle,
        description: newDesc || ""
      });

      await loadCourses();
    });
  });

  document.querySelectorAll("[data-delete-course]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete this course?")) {
        await deleteDoc(doc(db, "courses", btn.dataset.deleteCourse));
        await loadAllData();
      }
    });
  });
}

/* Materials */

document.getElementById("materialForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    const file = document.getElementById("materialFile").files[0];
    const urlValue = document.getElementById("materialUrl").value;

    const uploaded = await getFileOrUrl(file, urlValue, "materials");

    await addDoc(collection(db, "materials"), {
      courseId: document.getElementById("materialCourse").value,
      week: Number(document.getElementById("materialWeek").value),
      type: document.getElementById("materialType").value,
      title: document.getElementById("materialTitle").value.trim(),
      releaseDate: document.getElementById("materialDate").value,
      fileUrl: uploaded.url,
      storagePath: uploaded.path,
      createdAt: serverTimestamp()
    });

    e.target.reset();
    await loadMaterials();
    alert("Material added");

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function loadMaterials() {
  const snap = await getDocs(collection(db, "materials"));

  const materials = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  materials.sort((a, b) => (a.week || 0) - (b.week || 0));

  const materialsList = document.getElementById("materialsList");

  if (materials.length === 0) {
    materialsList.innerHTML = `<p class="muted">No materials yet.</p>`;
    return;
  }

  materialsList.innerHTML = materials.map((m) => {
    const course = coursesCache.find((c) => c.id === m.courseId);

    return `
      <div class="item">
        <div class="item-title">${m.title}</div>
        <p class="muted">
          Course: ${course ? course.title : "Unknown"} |
          Week ${m.week} |
          ${m.type} |
          ${m.releaseDate}
        </p>

        <a class="link" href="${m.fileUrl}" target="_blank">Open file</a>

        <div class="small-actions">
          <button class="btn-blue" data-edit-material="${m.id}">Edit</button>
          <button class="btn-danger" data-delete-material="${m.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");

  document.querySelectorAll("[data-edit-material]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.editMaterial;
      const material = materials.find((m) => m.id === id);

      const newTitle = prompt("Material title:", material.title);
      if (!newTitle) return;

      const newWeek = prompt("Week:", material.week);

      await updateDoc(doc(db, "materials", id), {
        title: newTitle,
        week: Number(newWeek)
      });

      await loadMaterials();
    });
  });

  document.querySelectorAll("[data-delete-material]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete material?")) {
        await deleteDoc(doc(db, "materials", btn.dataset.deleteMaterial));
        await loadMaterials();
      }
    });
  });
}

/* Assignments */

document.getElementById("assignmentForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    const file = document.getElementById("assignmentFile").files[0];
    const urlValue = document.getElementById("assignmentFileUrl").value;

    const uploaded = await getFileOrUrl(file, urlValue, "assignments");

    await addDoc(collection(db, "assignments"), {
      courseId: document.getElementById("assignmentCourse").value,
      title: document.getElementById("assignmentTitle").value.trim(),
      description: document.getElementById("assignmentDesc").value.trim(),
      fileUrl: uploaded.url,
      storagePath: uploaded.path,
      releaseDate: document.getElementById("assignmentRelease").value,
      deadline: document.getElementById("assignmentDeadline").value,
      createdAt: serverTimestamp()
    });

    e.target.reset();
    await loadAssignments();
    alert("Assignment added");

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function loadAssignments() {
  const snap = await getDocs(collection(db, "assignments"));

  const assignments = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  const assignmentsList = document.getElementById("assignmentsList");

  if (assignments.length === 0) {
    assignmentsList.innerHTML = `<p class="muted">No assignments yet.</p>`;
    return;
  }

  assignmentsList.innerHTML = assignments.map((a) => {
    const course = coursesCache.find((c) => c.id === a.courseId);
    const expired = new Date() > new Date(a.deadline);

    return `
      <div class="item">
        <div class="item-title">${a.title}</div>
        <p class="muted">
          Course: ${course ? course.title : "Unknown"} |
          Released: ${a.releaseDate} |
          Deadline: ${a.deadline}
        </p>

        <span class="badge ${expired ? "badge-red" : "badge-green"}">
          ${expired ? "Closed" : "Open"}
        </span>

        <p>${a.description || ""}</p>
        <a class="link" href="${a.fileUrl}" target="_blank">Open assignment file</a>

        <div class="small-actions">
          <button class="btn-blue" data-edit-assignment="${a.id}">Edit</button>
          <button class="btn-danger" data-delete-assignment="${a.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");

  document.querySelectorAll("[data-edit-assignment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.editAssignment;
      const assignment = assignments.find((a) => a.id === id);

      const newTitle = prompt("Assignment title:", assignment.title);
      if (!newTitle) return;

      const newDeadline = prompt("Deadline:", assignment.deadline);

      await updateDoc(doc(db, "assignments", id), {
        title: newTitle,
        deadline: newDeadline
      });

      await loadAssignments();
    });
  });

  document.querySelectorAll("[data-delete-assignment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete assignment?")) {
        await deleteDoc(doc(db, "assignments", btn.dataset.deleteAssignment));
        await loadAssignments();
      }
    });
  });
}

/* Timetable */

document.getElementById("timetableForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    await addDoc(collection(db, "timetable"), {
      day: document.getElementById("ttDay").value,
      start: document.getElementById("ttStart").value,
      end: document.getElementById("ttEnd").value,
      subject: document.getElementById("ttSubject").value.trim(),
      instructor: document.getElementById("ttInstructor").value.trim(),
      room: document.getElementById("ttRoom").value.trim(),
      type: document.getElementById("ttType").value,
      createdAt: serverTimestamp()
    });

    e.target.reset();
    await loadTimetable();
    alert("Session added");

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function loadTimetable() {
  const snap = await getDocs(collection(db, "timetable"));

  const sessions = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  const timetableList = document.getElementById("timetableList");

  if (sessions.length === 0) {
    timetableList.innerHTML = `<p class="muted">No timetable sessions yet.</p>`;
    return;
  }

  timetableList.innerHTML = sessions.map((s) => `
    <div class="item">
      <div class="item-title">${s.subject}</div>
      <p class="muted">
        ${s.day} |
        ${s.start} - ${s.end} |
        ${s.type} |
        Room: ${s.room || "-"} |
        Instructor: ${s.instructor || "-"}
      </p>

      <div class="small-actions">
        <button class="btn-blue" data-edit-session="${s.id}">Edit</button>
        <button class="btn-danger" data-delete-session="${s.id}">Delete</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-edit-session]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.editSession;
      const session = sessions.find((s) => s.id === id);

      const newSubject = prompt("Subject:", session.subject);
      if (!newSubject) return;

      const newRoom = prompt("Room:", session.room || "");

      await updateDoc(doc(db, "timetable", id), {
        subject: newSubject,
        room: newRoom
      });

      await loadTimetable();
    });
  });

  document.querySelectorAll("[data-delete-session]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete session?")) {
        await deleteDoc(doc(db, "timetable", btn.dataset.deleteSession));
        await loadTimetable();
      }
    });
  });
}

/* Warnings */

document.getElementById("warningForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    await addDoc(collection(db, "attendanceWarnings"), {
      studentId: document.getElementById("warningStudentId").value.trim(),
      course: document.getElementById("warningCourse").value.trim(),
      title: document.getElementById("warningTitle").value.trim(),
      message: document.getElementById("warningMessage").value.trim(),
      createdAt: serverTimestamp()
    });

    e.target.reset();
    await loadWarnings();
    alert("Warning added");

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
});

async function loadWarnings() {
  const snap = await getDocs(collection(db, "attendanceWarnings"));

  const warnings = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  const warningsList = document.getElementById("warningsList");

  if (warnings.length === 0) {
    warningsList.innerHTML = `<p class="muted">No warnings yet.</p>`;
    return;
  }

  warningsList.innerHTML = warnings.map((w) => `
    <div class="item notice-card">
      <div class="item-title">${w.title}</div>
      <p class="muted">Student ID: ${w.studentId} | Course: ${w.course}</p>
      <p>${w.message}</p>

      <div class="small-actions">
        <button class="btn-danger" data-delete-warning="${w.id}">Delete</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-delete-warning]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete warning?")) {
        await deleteDoc(doc(db, "attendanceWarnings", btn.dataset.deleteWarning));
        await loadWarnings();
      }
    });
  });
}

/* Submissions */

async function loadSubmissions() {
  const snap = await getDocs(collection(db, "submissions"));

  const submissions = snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));

  const submissionsList = document.getElementById("submissionsList");

  if (submissions.length === 0) {
    submissionsList.innerHTML = `<p class="muted">No submissions yet.</p>`;
    return;
  }

  submissionsList.innerHTML = submissions.map((s) => `
    <div class="item">
      <div class="item-title">${s.assignmentTitle || "Assignment"}</div>

      <p class="muted">
        Student ID: ${s.studentId || ""} |
        Student: ${s.studentName || ""}
      </p>

      <a class="link" href="${s.submissionUrl || s.submissionLink}" target="_blank">Open submission</a>

      <hr />

      <label>Grade</label>
      <input type="number" placeholder="Grade" value="${s.grade ?? ""}" data-grade-input="${s.id}" />

      <div class="small-actions">
        <button class="btn-blue" data-save-grade="${s.id}">Save Grade</button>
        <button class="btn-danger" data-delete-submission="${s.id}">Delete Submission</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-save-grade]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.saveGrade;
      const input = document.querySelector(`[data-grade-input="${id}"]`);

      await updateDoc(doc(db, "submissions", id), {
        grade: Number(input.value),
        gradedAt: serverTimestamp()
      });

      alert("Grade saved");
      await loadSubmissions();
    });
  });

  document.querySelectorAll("[data-delete-submission]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Delete submission?")) {
        await deleteDoc(doc(db, "submissions", btn.dataset.deleteSubmission));
        await loadSubmissions();
      }
    });
  });
}