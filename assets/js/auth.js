
// Very simple client-side auth for MVP purposes only.
const DEMO_USERS = [
  { name: "Phaswane Ramokone", employeeId: "PH12345", pin: "1234" },
  { name: "Demo User", employeeId: "PH00001", pin: "0000" }
];

function login(name, employeeId, pin){
  const user = DEMO_USERS.find(u => u.name.trim().toLowerCase() === name.trim().toLowerCase() &&
    u.employeeId.trim().toUpperCase() === employeeId.trim().toUpperCase() && u.pin === pin);
  if(user){
    localStorage.setItem('sessionUser', JSON.stringify(user));
    return true;
  }
  return false;
}

function getSessionUser(){
  const raw = localStorage.getItem('sessionUser');
  return raw ? JSON.parse(raw) : null;
}

function requireAuth(){
  const u = getSessionUser();
  if(!u){ window.location.href = "login.html"; }
  return u;
}

function logout(){
  localStorage.removeItem('sessionUser');
  window.location.href = "login.html";
}
