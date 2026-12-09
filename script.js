alert("JavaScript loaded successfully!");
let timerInterval = null;
let remainingSeconds = 40 * 60;
let currentMode = "lesson";
let isRunning = false;
let currentLanguage = "en";

let lessonDuration = 40;
let breakDuration = 15;

const timer = document.getElementById("timer");
const statusText = document.getElementById("timerStatus");

function updateTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  timer.textContent =
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");
}

function playBell() {
  const audioContext = new (
    window.AudioContext || window.webkitAudioContext
  )();

  [0, 0.5, 1].forEach(delay => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    gain.gain.setValueAtTime(
      0.3, audioContext.currentTime + delay
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001, audioContext.currentTime + delay + 0.35
    );

    oscillator.start(audioContext.currentTime + delay);
    oscillator.stop(audioContext.currentTime + delay + 0.35);
  });
}

function announce(messageEn, messageAm) {
  const message = currentLanguage === "am"
    ? messageAm
    : messageEn;

  alert(messageEn + "\n\n" + messageAm);

  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);

    speech.lang = currentLanguage === "am"
      ? "am-ET"
      : "en-US";

    speechSynthesis.speak(speech);
  }
}


function startLesson() {
  if (isRunning) return;

  if (remainingSeconds <= 0) {
    remainingSeconds = currentMode === "lesson"
      ? lessonDuration * 60
      : breakDuration * 60;
  }

  isRunning = true;
  playBell();

  statusText.textContent =
    currentMode === "lesson" ? "Lesson in progress" : "Break time";

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateTimer();

    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      isRunning = false;

      playBell();

      if (currentMode === "lesson") {
        announce(
          "The lesson time is over.",
          "የትምህርት ክፍለ ጊዜው አብቅቷል።"
        );

        currentMode = "break";
        remainingSeconds = breakDuration * 60;

        statusText.textContent = "Break time – Ready";
      } else {
        announce(
          "Break time is over. Prepare for the next lesson.",
          "የእረፍት ጊዜው አብቅቷል።"
        );

        currentMode = "lesson";
        remainingSeconds = lessonDuration * 60;

        statusText.textContent = "Next lesson – Ready";
      }

      updateTimer();
    }
  }, 1000);
}

function pauseLesson() {
  clearInterval(timerInterval);
  isRunning = false;
  statusText.textContent = "Paused";
}

function resetLesson() {
  clearInterval(timerInterval);
  isRunning = false;
  currentMode = "lesson";
  remainingSeconds = lessonDuration * 60;

  statusText.textContent = "Ready to Start";
  updateTimer();
}

function saveSettings() {
  const teacher = document.getElementById("teacher").value;
  const subject = document.getElementById("subject").value;

  const duration = Number(
    document.getElementById("duration").value
  );

  const breakTime = Number(
    document.getElementById("breakDuration").value
  );

  if (
    !Number.isInteger(duration) || duration < 1 ||
    !Number.isInteger(breakTime) || breakTime < 1
  ) {
    alert("Enter valid lesson and break durations.");
    return;
  }

  clearInterval(timerInterval);
  isRunning = false;

  lessonDuration = duration;
  breakDuration = breakTime;
  currentMode = "lesson";
  remainingSeconds = lessonDuration * 60;

  document.getElementById("lessonTitle").textContent =
    subject || "Lesson Time";

  document.getElementById("welcome").textContent =
    teacher ? "Teacher: " + teacher : "Welcome to Smart School Bell";

  updateTimer();
  statusText.textContent = "Settings Saved";
  alert("Settings saved successfully!");
}

function changeLanguage() {
  currentLanguage = currentLanguage === "en" ? "am" : "en";

  document.getElementById("langBtn").textContent =
    currentLanguage === "en" ? "አማርኛ" : "English";

  document.getElementById("welcome").textContent =
    currentLanguage === "en"
      ? "Welcome to Smart School Bell"
      : "ወደ ትምህርት ቤት ደወል በደህና መጡ";

  document.getElementById("lessonTitle").textContent =
    currentLanguage === "en" ? "Lesson Time" : "የትምህርት ጊዜ";
}

updateTimer();
let schoolSchedule = [];
let autoBellInterval = null;
let lastBellEvent = "";

function generateSchedule() {
  const start = document.getElementById("schoolStart").value;
  const count = Number(document.getElementById("lessonCount").value);

  if (!start || !Number.isInteger(count) || count < 1 || count > 12) {
    alert("Enter valid schedule settings.");
    return;
  }

  const [hours, minutes] = start.split(":").map(Number);

  let currentMinutes = hours * 60 + minutes;
  schoolSchedule = [];

  for (let i = 1; i <= count; i++) {
    const startTime = formatTime(currentMinutes);

    currentMinutes += lessonDuration * 1;

    const endTime = formatTime(currentMinutes);

    schoolSchedule.push({
      lesson: i,
      start: startTime,
      end: endTime
    });

    if (i < count) {
      currentMinutes += breakDuration;
    }
  }

  displaySchedule();
}

function formatTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;

  return String(h).padStart(2, "0") + ":" +
         String(m).padStart(2, "0");
}

function displaySchedule() {
  const container = document.getElementById("scheduleList");

  container.innerHTML = "";

  schoolSchedule.forEach(item => {
    const div = document.createElement("div");

    div.className = "schedule-item";

    div.textContent =
      "Lesson " + item.lesson +
      " | Start: " + item.start +
      " | End: " + item.end;

    container.appendChild(div);
  });
}

function startAutomaticBell() {
  if (!document.getElementById("autoBell").checked) {
    alert("Automatic Bell is disabled.");
    return;
  }

  if (schoolSchedule.length === 0) {
    generateSchedule();
  }

  if (schoolSchedule.length === 0) return;

  if (autoBellInterval || teacherBellInterval) {
    alert("Automatic Bell is already running.");
    return;
  }

  announcedTeacherEvents.clear();

  checkScheduleEvents();
  checkTeacherScheduleEvents();

  autoBellInterval = setInterval(checkScheduleEvents, 1000);
  teacherBellInterval = setInterval(checkTeacherScheduleEvents, 1000);

  alert("School and Teacher Automatic Bells Started!");
}

// DAILY BELL HISTORY
let bellHistory = JSON.parse(
  localStorage.getItem("school_bell_history") || "[]"
);

function saveBellHistory(message) {
  const record = {
    message: message,
    date: new Date().toLocaleDateString(),
    time: new Date().toLocaleTimeString()
  };

  bellHistory.unshift(record);

  localStorage.setItem(
    "school_bell_history",
    JSON.stringify(bellHistory)
  );

  displayBellHistory();
}

function displayBellHistory() {
  const container = document.getElementById("bellHistory");
  if (!container) return;

  container.innerHTML = "";

  bellHistory.forEach(record => {
    const item = document.createElement("p");
    item.textContent =
      record.date + " | " + record.time + " | " + record.message;

    container.appendChild(item);
  });
}

function clearBellHistory() {
  if (!confirm("Are you sure you want to clear bell history?")) return;

  bellHistory = [];

  localStorage.removeItem("school_bell_history");

  displayBellHistory();
}

displayBellHistory();
function checkScheduleEvents() {
  const now = new Date();

  const currentTime =
    String(now.getHours()).padStart(2, "0") + ":" +
    String(now.getMinutes()).padStart(2, "0");

  const currentDate = now.toDateString();

  schoolSchedule.forEach(item => {
    let events = [
      {
        time: item.start,
        message: "Lesson " + item.lesson + " has started."
      },
      {
        time: item.end,
        message: "Lesson " + item.lesson + " has ended."
      }
    ];

    events.forEach(event => {
      const eventId = currentDate + "-" +
        item.lesson + "-" + event.time;

      if (
        event.time === currentTime &&
        lastBellEvent !== eventId
      ) {
        lastBellEvent = eventId;
        playBell();
       saveBellHistory(event.message); 
        announce(event.message, "የትምህርት ሰዓት ማሳወቂያ።");
      }
    });
  });
}

function stopAutomaticBell() {
  clearInterval(autoBellInterval);
  autoBellInterval = null;
clearInterval(teacherBellInterval);
teacherBellInterval = null;  
  alert("Automatic Bell Stopped.");
}
let teacherSchedules = JSON.parse(
  localStorage.getItem("school_teachers") || "[]"
);
let editingTeacherIndex = -1;

function addTeacherSchedule() {

  const teacher = document.getElementById("teacherName").value.trim();
  const grade = document.getElementById("grade").value.trim();
  const subject = document.getElementById("subjectName").value.trim();
  const start = document.getElementById("teacherStart").value;
  const end = document.getElementById("teacherEnd").value;

  if (!teacher || !grade || !subject || !start || !end) {
    alert("Please complete all fields.");
    return;
  }
if (start >= end) {
  alert("End time must be later than start time.");
  return;
}  
// CHECK TEACHER TIME CONFLICT
const conflict = teacherSchedules.find((item, index) => {

  // Skip the current record when editing
  if (editingTeacherIndex === index) {
    return false;
  }

  const sameTeacher =
    item.teacher.toLowerCase() === teacher.toLowerCase();

  const sameGrade =
    item.grade.toLowerCase() === grade.toLowerCase();

  const teacherBusy =
    sameTeacher && start < item.end && end > item.start;

  const classBusy =
    sameGrade && start < item.end && end > item.start;

  return teacherBusy || classBusy;
});

if (conflict) {
  alert(
    "Schedule Conflict!\n" +
    "This teacher or class already has a lesson during this time."
  );
  return;
}
 const newTeacher = {
  teacher,
  grade,
  subject,
  start,
  end
};

const wasEditing = editingTeacherIndex >= 0;

if (wasEditing) {
  teacherSchedules[editingTeacherIndex] = newTeacher;
  editingTeacherIndex = -1;
} else {
  teacherSchedules.push(newTeacher);
}
localStorage.setItem(
    "school_teachers",
    JSON.stringify(teacherSchedules)
  );

  displayTeacherSchedules();

  document.getElementById("teacherName").value = "";
  document.getElementById("grade").value = "";
  document.getElementById("subjectName").value = "";
  document.getElementById("teacherStart").value = "";
  document.getElementById("teacherEnd").value = "";

if (wasEditing) {
  alert("Teacher schedule updated!");
} else {
  alert("Teacher schedule saved!");
}
}
  
function displayTeacherSchedules() {

  const container = document.getElementById("teacherRecords");

  if (!container) return;

  container.innerHTML = "";

  teacherSchedules.forEach((item, index) => {

    const div = document.createElement("div");

    div.className = "schedule-item";

    const title = document.createElement("h3");
    title.textContent = item.teacher;

    const details = document.createElement("p");
    details.textContent =
      item.grade + " | " + item.subject +
      " | " + item.start + " - " + item.end;
   const editBtn = document.createElement("button");
editBtn.textContent = "Edit";

editBtn.onclick = function() {
  document.getElementById("teacherName").value = item.teacher;
  document.getElementById("grade").value = item.grade;
  document.getElementById("subjectName").value = item.subject;
  document.getElementById("teacherStart").value = item.start;
  document.getElementById("teacherEnd").value = item.end;

  editingTeacherIndex = index;

  alert("Edit the information and click Save.");
};

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = function() {
      teacherSchedules.splice(index, 1);

      localStorage.setItem(
        "school_teachers",
        JSON.stringify(teacherSchedules)
      );

      displayTeacherSchedules();
    };

 div.appendChild(title);
div.appendChild(details);
div.appendChild(editBtn);
div.appendChild(deleteBtn);   

    container.appendChild(div);
  });
}

displayTeacherSchedules();
// TEACHER LESSON END ANNOUNCEMENT

let teacherBellInterval = null;
let announcedTeacherEvents = new Set();

function checkTeacherScheduleEvents() {

  const now = new Date();

  const currentTime =
    String(now.getHours()).padStart(2, "0") + ":" +
    String(now.getMinutes()).padStart(2, "0");

  const today = now.toDateString();

  teacherSchedules.forEach((teacher, index) => {

    const eventKey =
      today + "-" + index + "-" + teacher.end;

    if (
      currentTime === teacher.end &&
      !announcedTeacherEvents.has(eventKey)
    ) {

      announcedTeacherEvents.add(eventKey);

      playBell();

      const englishMessage =
        "Attention! " + teacher.teacher +
        ". Your lesson time for " + teacher.subject +
        " in " + teacher.grade + " is over.";

      const amharicMessage =
        "ትኩረት! " + teacher.teacher +
        " የ" + teacher.grade + " " +
        teacher.subject + " የትምህርት ጊዜዎ አብቅቷል።";
   saveBellHistory(englishMessage);   

   speakTeacherName(teacher.teacher);
      announce(englishMessage, amharicMessage);
    announceNextTeacher(teacher);  
    }
  });
}
function speakTeacherName(name) {
  const message = new SpeechSynthesisUtterance(
    "Attention! Teacher " + name +
    ", your lesson time is finished."
  );

  message.lang = "en-US";
  message.rate = 0.9;

  speechSynthesis.speak(message);
}
function testTeacherVoice() {
  const name = prompt("Enter teacher name:");

  if (!name || !name.trim()) {
    alert("Please enter teacher name.");
    return;
  }

  speakTeacherName(name.trim());
}
function announceNextTeacher(currentTeacher) {

  const nextTeacher = teacherSchedules
   .filter(item =>
  item.start >= currentTeacher.end &&
  item.teacher !== currentTeacher.teacher
) 
    .sort((a, b) => a.start.localeCompare(b.start))[0];

  if (!nextTeacher) {
    announce(
      "There is no next teacher scheduled.",
      "ቀጣይ መምህር አልተመደበም።"
    );
    return;
  }

  const english =
    "Next teacher is " + nextTeacher.teacher +
    " for " + nextTeacher.subject;

  const amharic =
    "ቀጣዩ መምህር " + nextTeacher.teacher +
    " ነው።";

  announce(english, amharic);
}
