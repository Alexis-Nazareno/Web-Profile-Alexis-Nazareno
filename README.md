# Portfolio CMS

This Next.js application uses Firebase Authentication and Cloud Firestore for
the admin dashboard and published portfolio content. Images, the CV PDF, and
certificate documents are uploaded directly to Cloudinary using an unsigned
upload preset. Vercel
hosts the site; no custom server or Cloud Functions are used.

The admin dashboard at `/admin` manages Home, About, Contact, Experience,
Projects, Training & Certificates, Work Achievements, Work Memories, and Work Lessons. Published Firestore documents update
the public pages live. The CV import button works only when the CMS collections
are empty; it publishes CV text, work history, projects, and training records.
It does not upload the original CV or any photos.

## Environment variables

Set the Firebase Web App values and admin UID in `.env.local` for local
development and in Vercel Environment Variables for deployment:

```text
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_FIREBASE_ADMIN_UID
```

Set these two public Cloudinary values for unsigned uploads:

```text
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
```

The public pages include route-specific titles and descriptions, a shared
social preview image, canonical URLs, and Open Graph/Twitter metadata. Set
`NEXT_PUBLIC_SITE_URL` to the canonical deployed URL if it differs from the
default portfolio domain.

The admin dashboard includes a Gemini-powered floating chat assistant. To
enable it, create a Gemini API key in Google AI Studio and set
`GEMINI_API_KEY` in `.env.local` and in the deployment environment. Keep this
key server-side; do not prefix it with `NEXT_PUBLIC_`. Gemini's free tier has
usage limits and availability can change. The assistant is restricted to the
configured Firebase admin account.

The homepage also has a public portfolio assistant. It answers questions about
published profile, experience, skills, projects, education, training,
achievements, and related career or technology topics; unrelated questions are
redirected. Public messages are limited to 900 characters, eight recent
messages, five requests per minute, and
30 per day per IP on each running server instance. The in-memory rate limit is
best-effort and may reset or vary between serverless instances. Only published
portfolio details are sent as context; unpublished admin drafts are not.

The cloud name and unsigned preset name are not secrets. The app does not use
or require a Cloudinary API secret or Firebase service account key.

## Cloudinary setup

1. In Cloudinary Console, open **Settings → Upload → Upload presets** and
   create an upload preset with **Signing Mode: Unsigned**.
2. Set its allowed formats to JPG, PNG, WEBP, GIF, PDF, DOC, and DOCX. The app accepts images
   and documents up to 5 MB each and checks file type and size before
   upload. The preset name is not a secret, so restrict the preset to only the
   formats and upload options this portfolio needs.
3. In Cloudinary security settings, enable **Allow delivery of PDF and ZIP
   files** so the public CV link can be opened.
4. Copy the Cloudinary cloud name and unsigned preset name into the two
   environment variables above, both locally and in Vercel.

Images use Cloudinary's image upload endpoint; CV PDFs and certificate documents use its raw file upload
endpoint. Each related Firestore content document stores the secure URL and
Cloudinary public ID. The profile supports one image; each project or
certificate supports up to four images.
In **Work Achievements** (next to Training & Certificates in the dashboard),
upload one PDF, DOC, or DOCX document per entry, then publish the entry to show
the file on the **Work achievements** footer page. These entries are separate
from the public training page. Previously uploaded document entries appear in
Work Achievements. Saving a draft does not update the public page.
Word files may download rather than preview in the browser. Ensure documents
are suitable for public access. Cloudinary account security and upload preset
settings must permit upload and delivery of these file types.
Each Work Memories album is independent of the Experience entries and can
contain up to 20 photos. Add a company, title, optional date and description,
then save a draft or publish it. Work Lessons can be saved and published
separately. Check that you have permission to publish photos of other people.

In **Work Lessons**, paste text or choose or drop a UTF-8 `.txt` file (up to
512 KB and 200 lessons). Headings or lines of three or more hyphens separate
entries; `Company — Title` also identifies the organization and title.
Organization and description are optional. Check and edit the preview
before saving drafts; a suspected introduction can be included if needed.
Only a title is required to save a lesson. Review and publish drafts when
ready. Save edits to existing lessons before importing, because the list
refreshes.

```text
**Company name**
## Lesson title
The lesson description.
---
**Another company**
## Another lesson
Another description.
```

For **Projects** and **Training & Certificates**, paste text or drop a UTF-8
`.txt` file in the corresponding section. Separate entries with `---` or
headings; review the preview before saving them as drafts. Projects accept
`Title`, `Description`, `Technologies` (comma separated), `Live URL`, and
`Source URL`. Training and certificates accept `Title`, `Description`,
`Organization` (or `Provider` / `Issuer`), and `Date` (or `Year`). Use
complete HTTP(S) URLs. Only titles are required; add images separately after
import. Save edits to existing entries first, because their list may refresh.
Published training and certificates appear newest first by their date. Use a
year (`2025`), month and year (`May 2025` or `2025-05`), or a full date
(`May 15, 2025` or `2025-05-15`). Dates without a month or day are sorted
as the start of that year or month; missing or unrecognized dates appear last
in their existing order. Training cards show up to four full, uncropped images;
select **View description** to read the complete description.

```text
Title: Example project
Description: A short description.
Technologies: React, Next.js
Live URL: https://example.com
---
Title: Another project
Description: Another description.
```

Because the preset is unsigned, the client can upload but cannot securely
delete assets from Cloudinary. Replacing or removing a file unlinks it from the
portfolio document; the asset remains in Cloudinary and can be manually
removed from the Cloudinary Media Library after checking that no saved or
published content uses it.

## Firebase setup

1. In Firebase Console, enable **Authentication → Sign-in method →
   Email/Password** and **Anonymous**, then create the admin account.
2. Create the Firestore database in Production mode if it does not exist.
3. Keep `NEXT_PUBLIC_FIREBASE_ADMIN_UID` and the UID in `firestore.rules`
   consistent with the Firebase Authentication admin account.

The CV import includes the public email and Manila location, not the phone
number or full street address. Upload only a public-safe CV PDF.

## Local development

```bash
npm install
npm run dev
```

Sign in at `/admin`. If the CMS collections are empty, choose
**Import and publish CV** to create the published Firestore documents.
In **Contact**, add complete profile links for the available social platforms
and choose **Publish changes** to display them in the footer.
Leave any unused links blank.

## Vercel deployment

Add all six `NEXT_PUBLIC_FIREBASE_*` variables and both
`NEXT_PUBLIC_CLOUDINARY_*` variables to **Vercel → Project → Settings →
Environment Variables** for each required environment. Add the Vercel domain
to **Firebase Console → Authentication → Settings → Authorized domains**,
then redeploy Vercel after updating environment variables.

## Firestore rules

The repository includes Firestore rules for the content collections and the
configured admin UID. The public feedback form can only create bounded,
pending submissions in `feedbackInbox`; only the admin can read or moderate
them. Visitors can read `publicFeedback`, but only the admin can publish to it.
Likes are stored once per Firebase anonymous user under each published
feedback item. Enable the Anonymous sign-in provider in Firebase Authentication;
visitors do not need a visible login screen. Clearing browser data or switching
devices can create a new anonymous identity.
In Firebase Console, open **Firestore Database → Rules**, publish the contents
of `firestore.rules`, and confirm the selected Firebase project matches
`NEXT_PUBLIC_FIREBASE_PROJECT_ID`. The feedback form will be blocked until the
rules are published to the project used by the site. Work Memories and Work
Lessons also require the updated rules for `draftMemories`, `publicMemories`,
`draftLessons`, and `publicLessons`. Publish the rules and refresh the admin
page before using those sections. No rules or hosting deployment is performed
by this setup.

## Useful commands

```bash
npm run dev
npm run build
npm run lint
npm start
```

## Icon license

Social media icons are from Bootstrap Icons:

The MIT License (MIT)

Copyright (c) 2019-2024 The Bootstrap Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
