/* www.harshitsh.com only sends people on to harshitsh.com, to the same page. It is separate from the site itself */
export default{fetch(q){const u=new URL(q.url);return Response.redirect('https://harshitsh.com'+u.pathname+u.search,301)}};
