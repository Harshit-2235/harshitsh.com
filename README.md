# harshitsh.com

Harshit Shah's portfolio: one page of plain HTML, CSS and JavaScript, with no build step.

- `site/` is the website. `site/data.js` is written by the work sheet, so don't edit it by hand.
- `manage.js` and `manage/` are the work sheet. Run `node manage.js`, then open http://localhost:4180
- `serve.js` shows the site on this computer. Run `node serve.js`
- `online/` puts the site on Cloudflare. Run `npm install` in there once, then `node publish.js`

## Not in this repository

The work sheet's own file (`work.json`) and anything not shown on the site. `node online/to-github.js "what changed"` leaves them out and pushes.

The films (`site/v/`), full-size photos (`site/ph/`) and original files (`drive/`) are too big for git. Keep a separate backup of them: the site can't be built or published without the first two.
