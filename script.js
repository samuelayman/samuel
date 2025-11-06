// بيانات النظام
let users = JSON.parse(localStorage.getItem("students")) || {};
let attendance = JSON.parse(localStorage.getItem("attendance")) || {};
let schedules = JSON.parse(localStorage.getItem("schedules")) || {};
let paymentStatus = JSON.parse(localStorage.getItem("paymentStatus")) || {}; // حالة الدفع
const TEACHER_ID = "1515";
const TEACHER_PASSWORD = "123456789";
let currentStudent = null;
let currentTeacher = null;
let qrCode = null;
let video = null;
let canvas = null;
let context = null;
let scanning = false;

// دوال عامة
function showScreen(screenId) {
  // إيقاف الكاميرا إذا كانت تعمل
  if (screenId !== "qrScanner" && video && video.srcObject) {
    stopCamera();
  }
  // إخفاء جميع الشاشات
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active");
  });
  // إظهار الشاشة المطلوبة
  document.getElementById(screenId).classList.add("active");
  // تنظيف الرسائل
  document.querySelectorAll(".message").forEach((msg) => {
    msg.textContent = "";
    msg.className = "message";
  });
}

// دالة مسح المحتوى عند التركيز
function clearInput(element) {
  element.value = "";
}

// دالة إنشاء رقم طالب عشوائي
function generateRandomStudentId() {
  const randomId = Math.floor(100000 + Math.random() * 900000).toString();
  document.getElementById("newStudentId").value = randomId;
  if (users[randomId]) {
    generateRandomStudentId();
  }
}

function generateRandomStudentIdForAdd() {
  const randomId = Math.floor(100000 + Math.random() * 900000).toString();
  document.getElementById("addStudentId").value = randomId;
  if (users[randomId]) {
    generateRandomStudentIdForAdd();
  }
}

// دالة عرض المواعيد المرتبطة بالصف المختار
function showClassSchedules() {
  const selectedClass = document.getElementById("studentClass").value;
  const groupSelect = document.getElementById("studentGroup");
  const schedulesInfo = document.getElementById("classSchedulesInfo");
  // تنظيف قائمة المجموعات
  groupSelect.innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
  if (!selectedClass) {
    schedulesInfo.innerHTML = "";
    return;
  }
  // البحث عن المواعيد المرتبطة بهذا الصف
  const classSchedules = [];
  for (const [scheduleId, schedule] of Object.entries(schedules)) {
    if (schedule.class === selectedClass) {
      classSchedules.push(schedule);
      // إضافة المجموعة إلى قائمة الاختيار
      const option = document.createElement("option");
      option.value = schedule.group;
      option.textContent = `${schedule.group} - ${schedule.time}`;
      groupSelect.appendChild(option);
    }
  }
  if (classSchedules.length > 0) {
    let html =
      '<div class="class-schedules-title">المواعيد المتاحة لهذا الصف:</div>';
    classSchedules.forEach((schedule) => {
      html += `
                <div class="class-schedule-item">
                    <strong>المجموعة:</strong> ${schedule.group} - 
                    <strong>الوقت:</strong> ${schedule.time}
                </div>
            `;
    });
    schedulesInfo.innerHTML = html;
  } else {
    schedulesInfo.innerHTML =
      '<div class="class-schedules-title" style="color: #dc3545;">لا توجد مواعيد مسجلة لهذا الصف</div>';
  }
}

// دالة عرض موعد المجموعة المختار
function showGroupSchedule() {
  // يمكن إضافة منطق إضافي هنا إذا لزم الأمر
}

// دوال تسجيل الدخول
document
  .getElementById("studentLoginForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    studentLogin();
  });
document
  .getElementById("teacherLoginForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    teacherLogin();
  });

function studentLogin() {
  const username = document.getElementById("studentUsername").value;
  const password = document.getElementById("studentPassword").value;
  const messageDiv = document.getElementById("studentLoginMessage");
  let foundUser = null;
  let userId = null;
  for (let [id, user] of Object.entries(users)) {
    if (
      user.username === username &&
      user.password === password &&
      user.type === "student"
    ) {
      foundUser = user;
      userId = id;
      break;
    }
  }
  if (foundUser) {
    currentStudent = foundUser;
    currentStudent.id = userId;
    showStudentDashboard();
    messageDiv.className = "message success";
    messageDiv.textContent = "تم تسجيل الدخول بنجاح!";
    document.getElementById("studentLoginForm").reset();
  } else {
    messageDiv.className = "message error";
    messageDiv.textContent = "اسم المستخدم أو كلمة المرور غير صحيحة!";
  }
}

function teacherLogin() {
  const teacherId = document.getElementById("teacherId").value;
  const password = document.getElementById("teacherPassword").value;
  const messageDiv = document.getElementById("teacherLoginMessage");
  if (teacherId === TEACHER_ID && password === TEACHER_PASSWORD) {
    currentTeacher = { id: teacherId };
    showTeacherDashboard();
    messageDiv.className = "message success";
    messageDiv.textContent = "مرحباً بك أستاذ/ة!";
    document.getElementById("teacherLoginForm").reset();
  } else {
    messageDiv.className = "message error";
    messageDiv.textContent = "رقم المعلم أو كلمة المرور غير صحيحة!";
  }
}

// دوال إنشاء الحساب
document
  .getElementById("createAccountForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    createStudentAccount();
  });

function createStudentAccount() {
  const studentId = document.getElementById("newStudentId").value;
  const name = document.getElementById("newStudentName").value;
  const username = document.getElementById("newStudentUsername").value;
  const password = document.getElementById("newStudentPassword").value;
  const phone = document.getElementById("newStudentPhone").value;
  const fatherPhone = document.getElementById("fatherPhone").value;
  const motherPhone = document.getElementById("motherPhone").value;
  const studentClass = document.getElementById("studentClass").value;
  const studentGroup = document.getElementById("studentGroup").value;
  const messageDiv = document.getElementById("createAccountMessage");
  if (!studentId) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء إنشاء رقم طالب عشوائي!";
    return;
  }
  if (!studentClass) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار الفصل الدراسي!";
    return;
  }
  if (!studentGroup) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار موعد المجموعة!";
    return;
  }
  // التحقق من وجود موعد لهذا الصف والمجموعة (إذا تم اختيار مجموعة)
  if (studentGroup) {
    let scheduleExists = false;
    for (let schedule of Object.values(schedules)) {
      if (schedule.class === studentClass && schedule.group === studentGroup) {
        scheduleExists = true;
        break;
      }
    }
    if (!scheduleExists) {
      messageDiv.className = "message error";
      messageDiv.textContent = "لا يوجد موعد مسجل لهذا الصف والمجموعة!";
      return;
    }
  }
  for (let user of Object.values(users)) {
    if (user.username === username) {
      messageDiv.className = "message error";
      messageDiv.textContent = "اسم المستخدم مسجل مسبقاً!";
      return;
    }
  }
  if (users[studentId]) {
    messageDiv.className = "message error";
    messageDiv.textContent = "رقم الطالب مسجل مسبقاً!";
    return;
  }
  users[studentId] = {
    name: name,
    username: username,
    password: password,
    phone: phone,
    fatherPhone: fatherPhone,
    motherPhone: motherPhone,
    studentClass: studentClass,
    studentGroup: studentGroup || null, // يمكن أن يكون فارغًا
    type: "student",
    createdDate: new Date().toLocaleString("ar-EG")
  };
  localStorage.setItem("students", JSON.stringify(users));
  messageDiv.className = "message success";
  messageDiv.textContent = "تم إنشاء الحساب بنجاح!";
  document.getElementById("createAccountForm").reset();
  document.getElementById("classSchedulesInfo").innerHTML = "";
  // إعادة تعيين قائمة المجموعات
  document.getElementById("studentGroup").innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
}

// دوال لوحة تحكم الطالب
function showStudentDashboard() {
  const studentInfo = document.getElementById("studentInfo");
  studentInfo.innerHTML = `
        <h3>معلومات الطالب</h3>
        <p><strong>الاسم:</strong> ${currentStudent.name}</p>
        <p><strong>اسم المستخدم:</strong> ${currentStudent.username}</p>
        <p><strong>رقم الطالب:</strong> ${currentStudent.id}</p>
        <p><strong>رقم هاتف الطالب:</strong> ${currentStudent.phone}</p>
        <p><strong>رقم هاتف الأب:</strong> ${currentStudent.fatherPhone}</p>
        <p><strong>رقم هاتف الأم:</strong> ${currentStudent.motherPhone}</p>
        <p><strong>الفصل الدراسي:</strong> ${currentStudent.studentClass}</p>
        <p><strong>موعد المجموعة:</strong> ${
          currentStudent.studentGroup || "لم يتم اختيار مجموعة"
        }</p>
        <p><strong>تاريخ التسجيل:</strong> ${currentStudent.createdDate}</p>
    `;
  document.getElementById("qrCodeContainer").innerHTML =
    '<div id="qrcode"></div>';
  showScreen("studentDashboard");
}

function showScheduleScreen() {
  showScreen("studentSchedule");
  loadAvailableSchedules();
}

function loadAvailableSchedules() {
  const schedulesContainer = document.getElementById("availableSchedules");
  if (Object.keys(schedules).length === 0) {
    schedulesContainer.innerHTML = "<p>لا توجد مواعيد متوفرة حالياً</p>";
    return;
  }
  let html = "<h3>المواعيد المتاحة</h3>";
  // ترتيب المواعيد حسب الوقت
  const sortedSchedules = Object.entries(schedules).sort((a, b) => {
    return a[1].time.localeCompare(b[1].time);
  });
  let hasSchedules = false;
  sortedSchedules.forEach(([scheduleId, schedule]) => {
    // عرض مواعيد المجموعة المحددة فقط
    if (
      currentStudent.studentGroup &&
      schedule.class === currentStudent.studentClass &&
      schedule.group === currentStudent.studentGroup
    ) {
      hasSchedules = true;
      html += `
                <div class="schedule-card">
                    <div class="schedule-time">${schedule.time}</div>
                    <div class="schedule-details">
                        <p><strong>الفصل:</strong> ${schedule.class}</p>
                        <p><strong>المجموعة:</strong> ${schedule.group}</p>
                    </div>
                </div>
            `;
    }
    // إذا لم يكن للطالب مجموعة، نعرض جميع مواعيد الصف
    else if (
      !currentStudent.studentGroup &&
      schedule.class === currentStudent.studentClass
    ) {
      hasSchedules = true;
      html += `
                <div class="schedule-card">
                    <div class="schedule-time">${schedule.time}</div>
                    <div class="schedule-details">
                        <p><strong>الفصل:</strong> ${schedule.class}</p>
                        <p><strong>المجموعة:</strong> ${schedule.group}</p>
                    </div>
                </div>
            `;
    }
  });
  if (!hasSchedules) {
    html += "<p>لا توجد مواعيد متوفرة لمجموعتك</p>";
  }
  schedulesContainer.innerHTML = html;
}

function generateQRCode() {
  const qrContainer = document.getElementById("qrcode");
  if (qrCode) {
    qrCode.clear();
    qrCode.makeCode("");
  }
  const qrData = `STUDENT:${currentStudent.id}:${currentStudent.name}`;
  qrCode = new QRCode(qrContainer, {
    text: qrData,
    width: 200,
    height: 200,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
  const qrContainerDiv = document.getElementById("qrCodeContainer");
  qrContainerDiv.innerHTML = `
        <div style="text-align: center;">
            <h3>رمز QR الخاص بك</h3>
            <div id="qrcode" style="display: inline-block;"></div>
            <p style="margin-top: 10px; font-size: 14px; color: #666;">
                قم بإظهار هذا الرمز للمعلم لتسجيل الحضور
            </p>
        </div>
    `;
  qrCode = new QRCode(document.getElementById("qrcode"), {
    text: qrData,
    width: 200,
    height: 200,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
}

// دوال لوحة تحكم المعلم
function showTeacherDashboard() {
  showScreen("teacherDashboard");
}

function showClassAttendance() {
  showScreen("selectClassScreen");
  // تعيين التاريخ الافتراضي ليوم اليوم
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("attendanceDate").value = today;
}

function managePaymentStatus() {
  showScreen("managePaymentStatusScreen");
}

function viewStudentsPaymentStatus() {
  showScreen("viewPaymentStatusScreen");
  loadStudentsPaymentStatus();
}

function updatePaymentStatus() {
  showScreen("updatePaymentStatusScreen");
  loadStudentsForUpdatePaymentStatus();
}

function manageSchedules() {
  showScreen("scheduleManagement");
  loadSchedulesList();
}

function manageStudents() {
  showScreen("manageStudents");
  loadStudentsListByClassAndGroup();
}

// دالة لعرض الطلاب مجمعة حسب الصفوف ومجموعاتهم
function loadStudentsListByClassAndGroup() {
  const studentsList = document.getElementById("studentsList");
  if (Object.keys(users).length === 0) {
    studentsList.innerHTML = "<p>لا توجد حسابات طلاب</p>";
    return;
  }
  // جمع الطلاب حسب الصف والمجموعة
  const studentsByClassAndGroup = {};
  for (const [studentId, info] of Object.entries(users)) {
    if (info.type === "student") {
      // نستخدم اسم الصف والمجموعة كمفتاح
      const classAndGroupKey = `${info.studentClass}-${
        info.studentGroup || "بدون مجموعة"
      }`;
      if (!studentsByClassAndGroup[classAndGroupKey]) {
        studentsByClassAndGroup[classAndGroupKey] = {
          class: info.studentClass,
          group: info.studentGroup || "بدون مجموعة",
          students: []
        };
      }
      studentsByClassAndGroup[classAndGroupKey].students.push({
        id: studentId,
        info: info
      });
    }
  }
  // عرض الطلاب مجمعة حسب الصف والمجموعة
  let html = "<h3>جميع الطلاب مجمعة حسب الصف والمجموعة</h3>";
  if (Object.keys(studentsByClassAndGroup).length === 0) {
    html += "<p>لا توجد حسابات طلاب</p>";
    studentsList.innerHTML = html;
    return;
  }
  // ترتيب الصفوف والأجزاء أبجديًا
  const sortedKeys = Object.keys(studentsByClassAndGroup).sort((a, b) => {
    const [classA, groupA] = a.split("-");
    const [classB, groupB] = b.split("-");
    if (classA !== classB) {
      return classA.localeCompare(classB); // ترتيب الصفوف
    }
    return groupA.localeCompare(groupB); // ترتيب المجموعات
  });
  sortedKeys.forEach((key) => {
    const classAndGroup = studentsByClassAndGroup[key];
    const groupDisplay =
      classAndGroup.group === "بدون مجموعة"
        ? "بدون مجموعة"
        : classAndGroup.group;
    html += `
            <div class="class-section">
                <h4 style="color: #667eea; margin-top: 30px; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
                    الصف: ${classAndGroup.class} - المجموعة: ${groupDisplay} - عدد الطلاب: ${classAndGroup.students.length}
                </h4>
        `;
    classAndGroup.students.forEach((student) => {
      const paymentInfo = getStudentPaymentStatus(student.id);
      html += `
                <div class="student-card">
                    <div class="student-info">
                        <p><strong>الاسم:</strong> ${student.info.name}</p>
                        <p><strong>رقم الطالب:</strong> ${student.id}</p>
                        <p><strong>حالة الدفع:</strong> 
                            <span class="payment-status-badge ${paymentInfo.badgeClass}">
                                ${paymentInfo.status}
                            </span>
                        </p>
                    </div>
                    <div class="student-actions">
                        <button onclick="editStudent('${student.id}')">تعديل</button>
                        <button class="delete-btn" onclick="deleteStudentConfirm('${student.id}')">حذف</button>
                    </div>
                </div>
            `;
    });
    html += "</div>";
  });
  studentsList.innerHTML = html;
}

function searchStudents() {
  const searchTerm = document
    .getElementById("searchStudent")
    .value.toLowerCase();
  const studentsList = document.getElementById("studentsList");
  let html = "<h3>نتائج البحث</h3>";
  let found = false;
  // جمع الطلاب حسب الصف والمجموعة
  const studentsByClassAndGroup = {};
  for (const [studentId, info] of Object.entries(users)) {
    if (
      info.type === "student" &&
      (info.name.toLowerCase().includes(searchTerm) ||
        studentId.includes(searchTerm) ||
        info.username.toLowerCase().includes(searchTerm) ||
        info.studentClass.toLowerCase().includes(searchTerm) ||
        (info.studentGroup &&
          info.studentGroup.toLowerCase().includes(searchTerm)))
    ) {
      const classAndGroupKey = `${info.studentClass}-${
        info.studentGroup || "بدون مجموعة"
      }`;
      if (!studentsByClassAndGroup[classAndGroupKey]) {
        studentsByClassAndGroup[classAndGroupKey] = {
          class: info.studentClass,
          group: info.studentGroup || "بدون مجموعة",
          students: []
        };
      }
      studentsByClassAndGroup[classAndGroupKey].students.push({
        id: studentId,
        info: info
      });
      found = true;
    }
  }
  if (found) {
    // ترتيب الصفوف والأجزاء أبجديًا
    const sortedKeys = Object.keys(studentsByClassAndGroup).sort((a, b) => {
      const [classA, groupA] = a.split("-");
      const [classB, groupB] = b.split("-");
      if (classA !== classB) {
        return classA.localeCompare(classB); // ترتيب الصفوف
      }
      return groupA.localeCompare(groupB); // ترتيب المجموعات
    });
    sortedKeys.forEach((key) => {
      const classAndGroup = studentsByClassAndGroup[key];
      const groupDisplay =
        classAndGroup.group === "بدون مجموعة"
          ? "بدون مجموعة"
          : classAndGroup.group;
      html += `
                <div class="class-section">
                    <h4 style="color: #667eea; margin-top: 30px; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
                        الصف: ${classAndGroup.class} - المجموعة: ${groupDisplay} - عدد الطلاب: ${classAndGroup.students.length}
                    </h4>
            `;
      classAndGroup.students.forEach((student) => {
        const paymentInfo = getStudentPaymentStatus(student.id);
        html += `
                    <div class="student-card">
                        <div class="student-info">
                            <p><strong>الاسم:</strong> ${student.info.name}</p>
                            <p><strong>رقم الطالب:</strong> ${student.id}</p>
                            <p><strong>حالة الدفع:</strong> 
                                <span class="payment-status-badge ${paymentInfo.badgeClass}">
                                    ${paymentInfo.status}
                                </span>
                            </p>
                        </div>
                        <div class="student-actions">
                            <button onclick="editStudent('${student.id}')">تعديل</button>
                            <button class="delete-btn" onclick="deleteStudentConfirm('${student.id}')">حذف</button>
                        </div>
                    </div>
                `;
      });
      html += "</div>";
    });
  } else if (searchTerm) {
    html = "<p>لم يتم العثور على طلاب مطابقين</p>";
  } else {
    loadStudentsListByClassAndGroup(); // استخدم الدالة الجديدة هنا أيضًا
    return;
  }
  studentsList.innerHTML = html;
}

function loadSchedulesList() {
  const schedulesList = document.getElementById("schedulesList");
  if (Object.keys(schedules).length === 0) {
    schedulesList.innerHTML = "<p>لا توجد مواعيد مسجلة</p>";
    return;
  }
  let html = "<h3>جميع المواعيد</h3>";
  // ترتيب المواعيد حسب الوقت
  const sortedSchedules = Object.entries(schedules).sort((a, b) => {
    return b[1].time.localeCompare(a[1].time); // ترتيب تنازلي
  });
  sortedSchedules.forEach(([scheduleId, schedule]) => {
    html += `
            <div class="schedule-card">
                <div class="schedule-time">${schedule.time}</div>
                <div class="schedule-details">
                    <p><strong>الفصل:</strong> ${schedule.class}</p>
                    <p><strong>المجموعة:</strong> ${schedule.group}</p>
                </div>
                <div class="schedule-actions">
                    <button class="delete-btn" onclick="deleteSchedule('${scheduleId}')">حذف</button>
                </div>
            </div>
        `;
  });
  schedulesList.innerHTML = html;
}

// نموذج إضافة الموعد
document
  .getElementById("scheduleForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    addSchedule();
  });

function addSchedule() {
  const time = document.getElementById("scheduleTime").value;
  const scheduleClass = document.getElementById("scheduleClass").value;
  const group = document.getElementById("scheduleGroup").value;
  const messageDiv = document.getElementById("scheduleMessage");
  if (!time || !scheduleClass || !group) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء ملء جميع الحقول!";
    return;
  }
  // التحقق من عدم تكرار الموعد لنفس الفصل والمجموعة
  for (let schedule of Object.values(schedules)) {
    if (schedule.class === scheduleClass && schedule.group === group) {
      messageDiv.className = "message error";
      messageDiv.textContent = "يوجد بالفعل موعد لهذا الفصل وهذه المجموعة!";
      return;
    }
  }
  const scheduleId = Date.now().toString();
  schedules[scheduleId] = {
    time: time,
    class: scheduleClass,
    group: group,
    createdAt: new Date().toLocaleString("ar-EG")
  };
  localStorage.setItem("schedules", JSON.stringify(schedules));
  messageDiv.className = "message success";
  messageDiv.textContent = "تم إضافة الموعد بنجاح!";
  // تنظيف النموذج
  document.getElementById("scheduleForm").reset();
  // إعادة تحميل القائمة
  loadSchedulesList();
}

function deleteSchedule(scheduleId) {
  if (confirm("هل أنت متأكد من حذف هذا الموعد؟")) {
    delete schedules[scheduleId];
    localStorage.setItem("schedules", JSON.stringify(schedules));
    loadSchedulesList();
  }
}

function showAddStudentForm() {
  showScreen("addStudentForm");
  generateRandomStudentIdForAdd();
  // تهيئة قائمة المجموعات
  document.getElementById("addStudentGroup").innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
}

function editStudent(studentId) {
  const student = users[studentId];
  document.getElementById("editStudentId").value = studentId;
  document.getElementById("editStudentName").value = student.name;
  document.getElementById("editStudentUsername").value = student.username;
  document.getElementById("editStudentPhone").value = student.phone;
  document.getElementById("editFatherPhone").value = student.fatherPhone;
  document.getElementById("editMotherPhone").value = student.motherPhone;
  document.getElementById("editStudentClass").value = student.studentClass;
  // تحديث قائمة المجموعات
  updateEditGroupSelect(student.studentClass, student.studentGroup);
  showScreen("editStudentForm");
}

// دالة تحديث قائمة المجموعات في نموذج التعديل
function updateEditGroupSelect(selectedClass, currentGroup = "") {
  const groupSelect = document.getElementById("editStudentGroup");
  groupSelect.innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
  if (selectedClass) {
    for (const [scheduleId, schedule] of Object.entries(schedules)) {
      if (schedule.class === selectedClass) {
        const option = document.createElement("option");
        option.value = schedule.group;
        option.textContent = `${schedule.group} - ${schedule.time}`;
        if (schedule.group === currentGroup) {
          option.selected = true;
        }
        groupSelect.appendChild(option);
      }
    }
  }
}

// دالة تحديث قائمة المجموعات في نموذج الإضافة
function updateAddGroupSelect(selectedClass, currentGroup = "") {
  const groupSelect = document.getElementById("addStudentGroup");
  groupSelect.innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
  if (selectedClass) {
    for (const [scheduleId, schedule] of Object.entries(schedules)) {
      if (schedule.class === selectedClass) {
        const option = document.createElement("option");
        option.value = schedule.group;
        option.textContent = `${schedule.group} - ${schedule.time}`;
        if (schedule.group === currentGroup) {
          option.selected = true;
        }
        groupSelect.appendChild(option);
      }
    }
  }
}

function deleteStudentConfirm(studentId) {
  if (confirm("هل أنت متأكد من حذف هذا الطالب؟")) {
    deleteStudent(studentId);
  }
}

function deleteStudent(studentId) {
  if (typeof studentId === "string") {
    // حذف من الزر
    delete users[studentId];
    // حذف حالة الدفع أيضاً
    if (paymentStatus[studentId]) {
      delete paymentStatus[studentId];
      localStorage.setItem("paymentStatus", JSON.stringify(paymentStatus));
    }
    localStorage.setItem("students", JSON.stringify(users));
    loadStudentsListByClassAndGroup();
    showScreen("manageStudents");
  } else {
    // حذف من نموذج التعديل
    const id = document.getElementById("editStudentId").value;
    delete users[id];
    // حذف حالة الدفع أيضاً
    if (paymentStatus[id]) {
      delete paymentStatus[id];
      localStorage.setItem("paymentStatus", JSON.stringify(paymentStatus));
    }
    localStorage.setItem("students", JSON.stringify(users));
    loadStudentsListByClassAndGroup();
    showScreen("manageStudents");
  }
}

// نموذج تعديل الطالب
document
  .getElementById("studentEditForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    updateStudent();
  });

function updateStudent() {
  const studentId = document.getElementById("editStudentId").value;
  const name = document.getElementById("editStudentName").value;
  const username = document.getElementById("editStudentUsername").value;
  const password = document.getElementById("editStudentPassword").value;
  const phone = document.getElementById("editStudentPhone").value;
  const fatherPhone = document.getElementById("editFatherPhone").value;
  const motherPhone = document.getElementById("editMotherPhone").value;
  const studentClass = document.getElementById("editStudentClass").value;
  const studentGroup = document.getElementById("editStudentGroup").value;
  const messageDiv = document.getElementById("editStudentMessage");
  if (!studentClass) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار الفصل الدراسي!";
    return;
  }
  if (!studentGroup) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار موعد المجموعة!";
    return;
  }
  // التحقق من وجود موعد لهذا الصف والمجموعة (إذا تم اختيار مجموعة)
  if (studentGroup) {
    let scheduleExists = false;
    for (let schedule of Object.values(schedules)) {
      if (schedule.class === studentClass && schedule.group === studentGroup) {
        scheduleExists = true;
        break;
      }
    }
    if (!scheduleExists) {
      messageDiv.className = "message error";
      messageDiv.textContent = "لا يوجد موعد مسجل لهذا الصف والمجموعة!";
      return;
    }
  }
  // التحقق من تفرد اسم المستخدم
  for (let [id, user] of Object.entries(users)) {
    if (id !== studentId && user.username === username) {
      messageDiv.className = "message error";
      messageDiv.textContent = "اسم المستخدم مسجل مسبقاً!";
      return;
    }
  }
  users[studentId].name = name;
  users[studentId].username = username;
  users[studentId].phone = phone;
  users[studentId].fatherPhone = fatherPhone;
  users[studentId].motherPhone = motherPhone;
  users[studentId].studentClass = studentClass;
  users[studentId].studentGroup = studentGroup || null;
  if (password) {
    users[studentId].password = password;
  }
  localStorage.setItem("students", JSON.stringify(users));
  messageDiv.className = "message success";
  messageDiv.textContent = "تم تحديث بيانات الطالب بنجاح!";
  setTimeout(() => {
    loadStudentsListByClassAndGroup();
    showScreen("manageStudents");
  }, 1500);
}

// نموذج إضافة طالب من المعلم
document
  .getElementById("teacherAddStudentForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    addStudentByTeacher();
  });

function addStudentByTeacher() {
  const studentId = document.getElementById("addStudentId").value;
  const name = document.getElementById("addStudentName").value;
  const username = document.getElementById("addStudentUsername").value;
  const password = document.getElementById("addStudentPassword").value;
  const phone = document.getElementById("addStudentPhone").value;
  const fatherPhone = document.getElementById("addFatherPhone").value;
  const motherPhone = document.getElementById("addMotherPhone").value;
  const studentClass = document.getElementById("addStudentClass").value;
  const studentGroup = document.getElementById("addStudentGroup").value;
  const messageDiv = document.getElementById("addStudentMessage");
  if (!studentId) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء إنشاء رقم طالب عشوائي!";
    return;
  }
  if (!studentClass) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار الفصل الدراسي!";
    return;
  }
  if (!studentGroup) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء اختيار موعد المجموعة!";
    return;
  }
  // التحقق من وجود موعد لهذا الصف والمجموعة (إذا تم اختيار مجموعة)
  if (studentGroup) {
    let scheduleExists = false;
    for (let schedule of Object.values(schedules)) {
      if (schedule.class === studentClass && schedule.group === studentGroup) {
        scheduleExists = true;
        break;
      }
    }
    if (!scheduleExists) {
      messageDiv.className = "message error";
      messageDiv.textContent = "لا يوجد موعد مسجل لهذا الصف والمجموعة!";
      return;
    }
  }
  for (let user of Object.values(users)) {
    if (user.username === username) {
      messageDiv.className = "message error";
      messageDiv.textContent = "اسم المستخدم مسجل مسبقاً!";
      return;
    }
  }
  if (users[studentId]) {
    messageDiv.className = "message error";
    messageDiv.textContent = "رقم الطالب مسجل مسبقاً!";
    return;
  }
  users[studentId] = {
    name: name,
    username: username,
    password: password,
    phone: phone,
    fatherPhone: fatherPhone,
    motherPhone: motherPhone,
    studentClass: studentClass,
    studentGroup: studentGroup || null,
    type: "student",
    createdDate: new Date().toLocaleString("ar-EG")
  };
  localStorage.setItem("students", JSON.stringify(users));
  messageDiv.className = "message success";
  messageDiv.textContent = "تم إضافة الطالب بنجاح!";
  setTimeout(() => {
    document.getElementById("teacherAddStudentForm").reset();
    loadStudentsListByClassAndGroup();
    showScreen("manageStudents");
  }, 1500);
}

function showAttendanceScanner() {
  showScreen("qrScanner");
  video = document.getElementById("video");
  canvas = document.getElementById("canvas");
  context = canvas.getContext("2d");
}

function showManualAttendance() {
  showScreen("manualAttendance");
  document.getElementById("manualStudentId").value = "";
}

// دوال ماسح QR بالكاميرا
function startCamera() {
  const messageDiv = document.getElementById("scannerMessage");
  const startBtn = document.getElementById("startCamera");
  const stopBtn = document.getElementById("stopCamera");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الكاميرا غير مدعومة في هذا المتصفح!";
    return;
  }
  navigator.mediaDevices
    .getUserMedia({
      video: { facingMode: "environment" }
    })
    .then(function (stream) {
      video.srcObject = stream;
      video.play();
      scanning = true;
      startBtn.style.display = "none";
      stopBtn.style.display = "block";
      messageDiv.className = "message success";
      messageDiv.textContent = "الكاميرا تعمل الآن. قم بمسح رمز QR للطالب";
      scanQRCode();
    })
    .catch(function (err) {
      messageDiv.className = "message error";
      messageDiv.textContent = "خطأ في تشغيل الكاميرا: " + err.message;
      console.error("خطأ في الكاميرا:", err);
    });
}

function stopCamera() {
  if (video && video.srcObject) {
    const stream = video.srcObject;
    const tracks = stream.getTracks();
    tracks.forEach(function (track) {
      track.stop();
    });
    video.srcObject = null;
    scanning = false;
    document.getElementById("startCamera").style.display = "block";
    document.getElementById("stopCamera").style.display = "none";
    document.getElementById("scannerMessage").textContent = "";
  }
}

function scanQRCode() {
  if (!scanning) return;
  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    if (window.jsQR) {
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code) {
        processQRCode(code.data);
        return;
      }
    }
  }
  setTimeout(scanQRCode, 100);
}

function processQRCode(qrData) {
  const messageDiv = document.getElementById("scannerMessage");
  if (qrData.startsWith("STUDENT:")) {
    const parts = qrData.split(":");
    if (parts.length >= 3) {
      const studentId = parts[1];
      const studentName = parts[2];
      if (users[studentId] && users[studentId].type === "student") {
        recordAttendance(studentId, studentName);
        messageDiv.className = "message success";
        messageDiv.textContent = `✅ تم تسجيل حضور الطالب: ${studentName}`;
        setTimeout(() => {
          stopCamera();
          showScreen("teacherDashboard");
        }, 2000);
      } else {
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ رمز QR غير صحيح!";
      }
    } else {
      messageDiv.className = "message error";
      messageDiv.textContent = "❌ تنسيط رمز QR غير صحيح!";
    }
  } else {
    messageDiv.className = "message error";
    messageDiv.textContent = "❌ هذا ليس رمز QR لطالب!";
  }
}

// تسجيل حضور يدوي
function manualAttendance() {
  const studentId = document.getElementById("manualStudentId").value;
  const messageDiv = document.getElementById("manualAttendanceMessage");
  if (!studentId.trim()) {
    messageDiv.className = "message error";
    messageDiv.textContent = "الرجاء إدخال رقم الطالب!";
    return;
  }
  if (users[studentId] && users[studentId].type === "student") {
    recordAttendance(studentId, users[studentId].name);
    messageDiv.className = "message success";
    messageDiv.textContent = `✅ تم تسجيل حضور الطالب: ${users[studentId].name}`;
    document.getElementById("manualStudentId").value = "";
  } else {
    messageDiv.className = "message error";
    messageDiv.textContent = "❌ رقم الطالب غير صحيح!";
  }
}

function recordAttendance(studentId, studentName) {
  const today = new Date().toISOString().split("T")[0];
  const timeNow = new Date().toLocaleTimeString("ar-EG");
  if (!attendance[today]) {
    attendance[today] = {};
  }
  attendance[today][studentId] = {
    name: studentName,
    time: timeNow,
    status: "حضور"
  };
  localStorage.setItem("attendance", JSON.stringify(attendance));
}

function viewTodayAttendance() {
  const today = new Date().toISOString().split("T")[0];
  const contentDiv = document.getElementById("teacherContent");
  let html = `<h3>حضور اليوم (${today})</h3>`;
  if (attendance[today] && Object.keys(attendance[today]).length > 0) {
    for (const [studentId, info] of Object.entries(attendance[today])) {
      html += `
                <div class="attendance-record">
                    <p><strong>رقم الطالب:</strong> ${studentId}</p>
                    <p><strong>الاسم:</strong> ${info.name}</p>
                    <p><strong>الوقت:</strong> ${info.time}</p>
                </div>
            `;
    }
  } else {
    html += "<p>لا توجد حضور مسجل لليوم</p>";
  }
  contentDiv.innerHTML = html;
  showScreen("teacherDashboard");
}

function viewAllAttendance() {
  const contentDiv = document.getElementById("teacherContent");
  if (Object.keys(attendance).length === 0) {
    contentDiv.innerHTML = "<p>لا توجد سجلات حضور</p>";
    showScreen("teacherDashboard");
    return;
  }
  let html = "<h3>سجل الحضور الكامل</h3>";
  const dates = Object.keys(attendance).sort().reverse();
  dates.forEach((date) => {
    const students = attendance[date];
    html += `<h4 style="margin-top: 20px; color: #667eea;">التاريخ: ${date}</h4><hr>`;
    for (const [studentId, info] of Object.entries(students)) {
      html += `
                <div class="attendance-record">
                    <p><strong>رقم الطالب:</strong> ${studentId}</p>
                    <p><strong>الاسم:</strong> ${info.name}</p>
                    <p><strong>الوقت:</strong> ${info.time}</p>
                    <p><strong>الحالة:</strong> ${info.status}</p>
                </div>
            `;
    }
  });
  contentDiv.innerHTML = html;
  showScreen("teacherDashboard");
}

// دوال إدارة حالة الدفع
function loadStudentsPaymentStatus() {
  const studentsList = document.getElementById("studentsPaymentStatus");
  if (Object.keys(users).length === 0) {
    studentsList.innerHTML = "<p>لا توجد حسابات طلاب</p>";
    return;
  }
  // جمع الطلاب حسب الصف
  const studentsByClass = {};
  for (const [studentId, info] of Object.entries(users)) {
    if (info.type === "student") {
      if (!studentsByClass[info.studentClass]) {
        studentsByClass[info.studentClass] = [];
      }
      studentsByClass[info.studentClass].push({
        id: studentId,
        info: info
      });
    }
  }
  let html = "<h3>حالة دفع الطلاب مجموعين حسب الصف</h3>";
  if (Object.keys(studentsByClass).length === 0) {
    html += "<p>لا توجد حسابات طلاب</p>";
    studentsList.innerHTML = html;
    return;
  }
  // ترتيب الصفوف أبجديًا
  const sortedClasses = Object.keys(studentsByClass).sort();
  sortedClasses.forEach((studentClass) => {
    const students = studentsByClass[studentClass];
    html += `
            <div class="class-section">
                <h4 style="color: #667eea; margin-top: 30px; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
                    الصف: ${studentClass} - عدد الطلاب: ${students.length}
                </h4>
        `;
    students.forEach((student) => {
      const paymentInfo = getStudentPaymentStatus(student.id);
      html += `
                <div class="payment-status-card">
                    <div class="student-info">
                        <p><strong>الاسم:</strong> ${student.info.name}</p>
                        <p><strong>رقم الطالب:</strong> ${student.id}</p>
                        <p><strong>موعد المجموعة:</strong> ${
                          student.info.studentGroup || "لم يتم اختيار مجموعة"
                        }</p>
                        <p><strong>حالة الدفع:</strong> 
                            <span class="payment-status-badge ${
                              paymentInfo.badgeClass
                            }">
                                ${paymentInfo.status}
                            </span>
                        </p>
                    </div>
                </div>
            `;
    });
    html += "</div>";
  });
  studentsList.innerHTML = html;
}

function loadStudentsForUpdatePaymentStatus() {
  const studentsList = document.getElementById("studentsUpdatePaymentStatus");
  if (Object.keys(users).length === 0) {
    studentsList.innerHTML = "<p>لا توجد حسابات طلاب</p>";
    return;
  }
  // جمع الطلاب حسب الصف
  const studentsByClass = {};
  for (const [studentId, info] of Object.entries(users)) {
    if (info.type === "student") {
      if (!studentsByClass[info.studentClass]) {
        studentsByClass[info.studentClass] = [];
      }
      studentsByClass[info.studentClass].push({
        id: studentId,
        info: info
      });
    }
  }
  let html = "<h3>تحديث حالة دفع الطلاب مجموعين حسب الصف</h3>";
  if (Object.keys(studentsByClass).length === 0) {
    html += "<p>لا توجد حسابات طلاب</p>";
    studentsList.innerHTML = html;
    return;
  }
  // ترتيب الصفوف أبجديًا
  const sortedClasses = Object.keys(studentsByClass).sort();
  sortedClasses.forEach((studentClass) => {
    const students = studentsByClass[studentClass];
    html += `
            <div class="class-section">
                <h4 style="color: #667eea; margin-top: 30px; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
                    الصف: ${studentClass} - عدد الطلاب: ${students.length}
                </h4>
        `;
    students.forEach((student) => {
      const paymentInfo = getStudentPaymentStatus(student.id);
      html += `
                <div class="payment-status-card">
                    <div class="student-info">
                        <p><strong>الاسم:</strong> ${student.info.name}</p>
                        <p><strong>رقم الطالب:</strong> ${student.id}</p>
                        <p><strong>موعد المجموعة:</strong> ${
                          student.info.studentGroup || "لم يتم اختيار مجموعة"
                        }</p>
                        <p><strong>حالة الدفع:</strong> 
                            <span class="payment-status-badge ${
                              paymentInfo.badgeClass
                            }">
                                ${paymentInfo.status}
                            </span>
                        </p>
                    </div>
                    <div class="payment-actions">
                        <button class="toggle-payment-btn" onclick="togglePaymentStatus('${
                          student.id
                        }')">
                            ${
                              paymentInfo.isPaid
                                ? "إلغاء الدفع"
                                : "تحديد كمدفوع"
                            }
                        </button>
                    </div>
                </div>
            `;
    });
    html += "</div>";
  });
  studentsList.innerHTML = html;
}

function getStudentPaymentStatus(studentId) {
  const student = users[studentId];
  if (!student)
    return {
      status: "غير محدد",
      badgeClass: "unpaid",
      paid: 0,
      remaining: 0,
      isPaid: false
    };
  // التحقق من حالة الدفع من localStorage
  if (paymentStatus[studentId]) {
    if (paymentStatus[studentId].isPaid) {
      return {
        status: "مدفوع بالكامل",
        badgeClass: "paid",
        paid: student.lessonFee || 0,
        remaining: 0,
        isPaid: true
      };
    } else {
      return {
        status: "غير مدفوع",
        badgeClass: "unpaid",
        paid: 0,
        remaining: student.lessonFee || 0,
        isPaid: false
      };
    }
  } else {
    // الافتراضي: غير مدفوع
    return {
      status: "غير مدفوع",
      badgeClass: "unpaid",
      paid: 0,
      remaining: student.lessonFee || 0,
      isPaid: false
    };
  }
}

function togglePaymentStatus(studentId) {
  const student = users[studentId];
  if (!student) return;
  // تهيئة حالة الدفع إذا لم تكن موجودة
  if (!paymentStatus[studentId]) {
    paymentStatus[studentId] = {
      isPaid: false,
      paidAmount: 0,
      updatedAt: new Date().toLocaleString("ar-EG")
    };
  }
  // تبديل الحالة
  paymentStatus[studentId].isPaid = !paymentStatus[studentId].isPaid;
  paymentStatus[studentId].updatedAt = new Date().toLocaleString("ar-EG");
  // حفظ التغييرات
  localStorage.setItem("paymentStatus", JSON.stringify(paymentStatus));
  // إعادة تحميل القائمة
  loadStudentsForUpdatePaymentStatus();
  // عرض رسالة نجاح
  const messageDiv = document.getElementById("paymentStatusContent");
  messageDiv.className = "message success";
  messageDiv.textContent = paymentStatus[studentId].isPaid
    ? `✅ تم تحديد الطالب ${student.name} كمدفوع`
    : `✅ تم إلغاء دفع الطالب ${student.name}`;
  setTimeout(() => {
    messageDiv.textContent = "";
    messageDiv.className = "message";
  }, 2000);
}

// توليد رقم طالب عشوائي تلقائيًا عند فتح شاشة إنشاء الحساب
document
  .getElementById("createAccountScreen")
  .addEventListener("click", function () {
    if (!document.getElementById("newStudentId").value) {
      generateRandomStudentId();
    }
  });

// إيقاف الكاميرا عند مغادرة الصفحة
window.addEventListener("beforeunload", function () {
  stopCamera();
});

// تهيئة النظام عند تحميل الصفحة
document.addEventListener("DOMContentLoaded", function () {
  console.log("نظام حضور الطلاب جاهز!");
  // تهيئة قائمة المجموعات في نماذج الإضافة والتعديل
  document.getElementById("editStudentGroup").innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
  document.getElementById("addStudentGroup").innerHTML =
    '<option value="">اختر موعد المجموعة (اختياري)</option>';
  document.getElementById("studentGroup").innerHTML =
    '<option value="">اختر موعد المجموعة</option>';
});