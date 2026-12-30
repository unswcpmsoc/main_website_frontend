### Getting started

Copy `.env.example` to `.env` and set `DEBUG=True` in it (only on your own computer). Then run `docker compose up`, you should get a local development server on `http://localhost:8000`. Use control-c or docker compose down to close.

![img.png](explanation_images/img1.png)
_I'm using PyCharm but any IDE will do_

I recommend using an IDE and the local database connector options. In this case on the right
I have access to the database running in production, and a local Docker database for testing. This makes it easy to add new
blogs if you don't want to use the REST requests.

![img.png](explanation_images/img2.png)

If you need to run migrations for the database use
```
docker compose exec web python manage.py makemigrations
docker compose exec web python manage.py migrate
```

Here are some of the requests in the backend:
```
GET /api/hello_world/ - To check its working

GET /api/blog_items - Get all blog items in a list from newest to oldest
GET /api/blog_items/shortened - Get all blog items newest to oldest, excluding the text field (which is very big)

POST /api/blog_items - Add blog items, payload as a list or just single JSON

GET /api/blog_items/by_name/{blog_name} - Get a blog by its name
GET /api/blog_items/by_id/{id} - Get a blog by its ID
GET /api/blog_items/by_slug/{slug}/ - Get a blog by its slug
GET /api/blog_items/filter_by_tags/?tags=Mathematics&tags=... - Get all blogs with a specific tag(s)
GET /api/blog_items/get_next_by_slug/{slug}/ - Get the next blog (based on chronological order, will loop around on the oldest blog to the newest blog)

DELETE /api/blog_items/{id} - Delete a blog by its ID
```

If you need to copy paste blogs between servers, I'd do the following
```
curl -X GET -H "Origin: http://localhost:4173" <BASE_URL>/api/blog_items/ | jq '.' > CPMSoc_Blogs.txt
```
Then copy the output from the txt file and place it into Postman or equivalent and do the relevant `POST` request with that as the payload.

![img.png](explanation_images/img3.png)

Writing needs an account with the matching permissions on blog items (`admin > Users`) or a superuser. After ten wrong passwords for an account (or thirty for any accounts), logins from that address are refused for 15 minutes.

On a server, start it with `docker compose -f docker-compose.yml up -d --build`, so that the development settings in `docker-compose.override.yml` stay out. In its `.env`, keep `DEBUG=False` and set your own `SECRET_KEY`.

The Python packages are listed in `requirements.in`. After a change there, run `uv pip compile --universal --generate-hashes requirements.in -o requirements.txt`.

I usually host on an EC2 instance, but since its dockerised it should work on any general cloud provider :)

For CORS, you'll need to want to allow the actual URL the website is hosted on. Look at `.env.example`.

There is a CI/CD pipeline if you go `github > workflows > deploy.yml`, setup for Amazon EC2. Though if you use a different cloud provider
feel free to change this. You'll need to place the relevant secrets in the github repository.

The posts of 2021 and 2022, from the old Blogger blog, are in `api/old_posts` (one Markdown file each, the rest in `posts.json`). `migrate` adds them once, and leaves alone any post that is already there. Their pictures are in `frontend/static/blog-images`.

As for adding infromation to a blog, its all in markdown, with support for Latex. I used an editor called Obsidian to convert the blogs but any
markdown based editor should work fine. When adding images to the blog, they must be on a publicly available URL. I usually use a public S3 bucket,
but any other alternative (e.g. just copy pasting from the relevant online website the image URL is from will work as well).