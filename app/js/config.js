// AHS_API: the school server's https address, when an app is built for one school only.
// Empty = the app asks for the school's address once and remembers it (one app for every school).
// In a browser at /app the server is always the one that served the page.
window.AHS_API = '';
// The app is for families, students and the bus supervisor (whose phone sends the bus position).
// The rest of the staff work in the computer program. Set to true to let them sign in here too.
window.AHS_STAFF_APP = false;
