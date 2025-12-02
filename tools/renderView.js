const ejs = require('ejs');
const fs = require('fs');
const path = require('path');

const viewPath = path.join(__dirname, '..', 'views', 'dashboard', 'overview.ejs');
const headerPath = path.join(__dirname, '..', 'views', 'include', 'header.ejs');

// Load view
const viewContent = fs.readFileSync(viewPath, 'utf8');

// Locals to pass during rendering
const locals = {
  user: { username: 'AdminTest', isadmin: 'YES', email: 'admintest@example.com' },
  postsByCategory: null
};

(async () => {
  try {
    const html = await ejs.render(viewContent, locals, { filename: viewPath, views: [path.join(__dirname, '..', 'views')], async: true });
    const headerCount = (html.match(/<header>/g) || []).length;
    console.log('Header count:', headerCount);
    // Show context around first 3 header occurrences
    let index = 0;
    let pos = 0;
    for (let i = 0; i < headerCount && i < 3; i++) {
      pos = html.indexOf('<header', pos);
      const snippet = html.slice(Math.max(0, pos - 100), pos + 200);
      console.log(`----- Header #${i+1} context -----`);
      console.log(snippet);
      pos += 1;
    }
  } catch (err) {
    console.error('Render error', err);
  }
})();