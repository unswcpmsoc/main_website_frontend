# Getting Started

Run `npm run dev` to test locally. This project uses SvelteKit for the frontend, and connects to a Django backend.

Static files such as the competiiton and workshop pdfs are stored under `competitions-data` and `workshops` in the static folder. Since they were moved from the old website,
I have just copied pasted this data across and tried to make the new website work with that is currently in those files (to save time
having to manually rewrite all the markdown files, routing, etc).

Its a static website: every page is built in advance, except for blog posts, single competitions and the 404 page. Those are drawn in the browser by `200.html`,
so the server has to answer with that file wherever there is no other. The `Dockerfile` does this with nginx, see `nginx.conf`. It also sends the security headers, and the
leaderboard files as plain text. Any other host (e.g. S3 with CloudFront) has to be set up to do the same.

When using in production, make sure to change the `.env` file to the actual
public api url though in production. It's set to `http://0.0.0.0:8000/` for now in the `.env.example` file, which is the port Django uses.

To deploy, build and run the `Dockerfile`, with the public api url as a build argument:
```
docker build --build-arg PUBLIC_API_BASE_URL=<API_URL> -t cpmsoc-frontend .
docker run -p 80:80 cpmsoc-frontend
```
For image assets, see `src > lib > assets`. The little graphics and gradient background effets are stored here. They were edited or made in Photoshop. The "grain" effect is done using the Camera Raw Filter and a grain size of 20-40.

Components are under `src > lib > ui`, the cloth of the home page is in `src > lib > cloth` and the dotted figures are in `src > lib > figure`

The main code is under `src > routes`. There is a folder for each page. Styling is done using tailwind.css, though there is some manual global styles as well
under `layout.css` (especially for making the leaderboards for competitions work).

The navigation menu is provided by Bits-UI, see here: https://bits-ui.com/docs/components/navigation-menu

If you are adding an workshop or competition, just do the same as you usually would for the old website creating a new folder and adding
relevant files under `static > competitions-data` or `static > workshops`. Then go into `routes > competitions > competitions.md`
or `routes > workshops > workshops.md` and modify it with the relevant links. The website uses a markdown parser called
Marked (https://www.npmjs.com/package/marked) to render it on the website.

API calls are made on the home page and the Blogs pages:
```
/api/events/upcoming/ - The upcoming events and the links to the calendar
/api/blog_items/by_slug/${slug}/ - Gets the relevant information for a blog
/api/blog_items/shortened/ - For browsing all available blogs, and for the "Read another article" section
```

Before a pull request, `npm run check`, `npm run lint` and `npm run build` should pass.

For an easter egg, there is a 404 error page with which has a nice graphic and displays some different error pages. On the
"Stay Updated" page, the `float Q_rsqrt(void) &#123; i  = 0x5f3759df - ( i >> 1 ); &#125;` text is inspired by https://en.wikipedia.org/wiki/Fast_inverse_square_root. Try to find a "COMPS" hidden in the binary somewhere on that same page :)

