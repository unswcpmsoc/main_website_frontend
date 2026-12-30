# Generated manually: the posts of 2021 and 2022 from the society's old Blogger blog.
# Their texts are the Markdown files in api/old_posts, everything else about them is in posts.json there.

import json
from datetime import date
from pathlib import Path

from django.db import migrations
from django.db.models import Q

FOLDER = Path(__file__).resolve().parent.parent / "old_posts"


def add_old_posts(apps, schema_editor):
    BlogItem = apps.get_model("api", "BlogItem")
    for post in json.loads((FOLDER / "posts.json").read_text(encoding="utf-8")):
        # A post somebody has already moved over by hand stays as it is
        if BlogItem.objects.filter(Q(slug=post["slug"]) | Q(blog_name=post["blog_name"])).exists():
            continue
        text = (FOLDER / f"{post['slug']}.md").read_text(encoding="utf-8")
        BlogItem.objects.create(**{**post, "date_published": date.fromisoformat(post["date_published"])}, text=text)


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0007_remove_item"),
    ]

    operations = [
        # Going back keeps the posts: they may have been edited since
        migrations.RunPython(add_old_posts, migrations.RunPython.noop),
    ]
