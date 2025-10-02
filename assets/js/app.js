
// Attendance, Leave, Payslips logic
const STORAGE_KEY = (user) => `clockin:${user.employeeId}`;

function getState(user){
  const raw = localStorage.getItem(STORAGE_KEY(user));
  if(!raw) return { attendance:{}, leaves:[] };
  try{ return JSON.parse(raw); } catch(e){ return { attendance:{}, leaves:[] }; }
}

function saveState(user, state){
  localStorage.setItem(STORAGE_KEY(user), JSON.stringify(state));
}

function isWeekend(date){
  const d = new Date(date);
  const day = d.getDay(); // 0 Sun, 6 Sat
  return day === 0 || day === 6;
}

function todayISO(){
  const now = new Date();
  return now.toISOString().slice(0,10);
}

function beforeCutoff(){
  // 11:00 local time cutoff
  const now = new Date();
  return now.getHours() < 11;
}

function markPresentToday(user){
  const state = getState(user);
  const key = todayISO();
  if(isWeekend(key)) return { ok:false, reason:"Weekend (Weekly Off)" };
  if(!beforeCutoff()) return { ok:false, reason:"Cutoff time passed (after 11:00)" };
  if(state.attendance[key] === "present") return { ok:false, reason:"Already marked" };
  state.attendance[key] = "present";
  saveState(user, state);
  return { ok:true };
}

// Build calendar with FullCalendar
function initAttendanceCalendar(user){
  const calendarEl = document.getElementById('calendar');
  const state = getState(user);
  const initialDate = new Date(); // today
  const events = [];

  // Add present days
  for(const [date, status] of Object.entries(state.attendance)){
    if(status === "present"){
      events.push({
        title: "Present (Approved)",
        start: date,
        display: "block",
        classNames: ["present-event"]
      });
    }
  }

  // Add weekly off for each weekend of current month (as background events)
  const year = initialDate.getFullYear();
  const month = initialDate.getMonth();
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  for(let d = new Date(start); d <= end; d.setDate(d.getDate()+1)){
    if(isWeekend(d)){
      events.push({
        title: "Weekly Off",
        start: new Date(d),
        allDay: true,
        display: "auto",
        classNames: ["weekly-off"]
      });
    }
  }

  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'dayGridMonth',
    height: 'auto',
    firstDay: 1, // Monday
    headerToolbar: { left: 'prev', center: 'title', right: 'next' },
    events: events
  });
  calendar.render();

  // Button state
  const btn = document.getElementById('markBtn');
  const statusP = document.getElementById('markStatus');
  function refreshBtn(){
    const key = todayISO();
    if(isWeekend(key)){
      btn.disabled = true;
      statusP.textContent = "Today is Weekly Off.";
      return;
    }
    if(!beforeCutoff()){
      btn.disabled = true;
      statusP.textContent = "Cutoff passed (after 11:00).";
      return;
    }
    const st = getState(user);
    if(st.attendance[key]==="present"){
      btn.disabled = true;
      statusP.textContent = "Today's attendance already marked.";
      return;
    }
    btn.disabled = false;
    statusP.textContent = "";
  }
  refreshBtn();

  btn.addEventListener('click', () => {
    const res = markPresentToday(user);
    if(res.ok){
      calendar.addEvent({
        title: "Present (Approved)",
        start: todayISO(),
        display: "block",
        classNames: ["present-event"]
      });
      btn.disabled = true;
      statusP.textContent = "Marked as Present (Approved).";
    } else {
      statusP.textContent = res.reason;
    }
  });
}

// Leave logic
function submitLeave(user, payload){
  const state = getState(user);
  state.leaves.push({ id: Date.now(), status: "Submitted", ...payload });
  saveState(user, state);
}

function listLeaves(user){
  const state = getState(user);
  return state.leaves.sort((a,b)=>b.id-a.id);
}

// Payslips
const PAYSLIPS = [
  { label: "August 2025", file: "assets/payslips/payslip_2025_08.pdf" },
  { label: "September 2025", file: "assets/payslips/payslip_2025_09.pdf" }
];
