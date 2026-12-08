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
    ? messageAm : messageEn;

  if ("speechSynthesis" in window) {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = currentLanguage === "am" ? "am-ET" : "en-US";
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
