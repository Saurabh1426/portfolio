# Saurabh Mhatre - Portfolio

Personal portfolio website built with static HTML, CSS, and JavaScript.

- **Live site:** https://frabjous-hummingbird-ed3de1.netlify.app/
- **GitHub repository:** https://github.com/Saurabh1426/portfolio
- **Current hosting:** Netlify (connected to GitHub)

## Project overview

The site contains pages for the portfolio home, projects, skills, about information, and contact details. Shared JavaScript provides site-wide behavior, and the resume page includes browser-side resume loading and parsing helpers. A small Python resume-classification experiment is also included in `ml/`; it is separate from the static website and is not run by Netlify.

## Pages and assets

- `index.html` - portfolio landing page
- `projects.html` - project information
- `skills.html` - skills page
- `about.html` - about and resume information
- `contact.html` - contact page
- `skills_backup.html` - backup copy of the skills page
- `assests/css/style.css` - shared site styles
- `assests/js/shared.js` - shared browser-side utilities
- `assests/js/interaction.js` - page interactions
- `assests/js/resume-loader.js` and `resume-nlp.js` - browser-side resume helpers
- `assests/images/` - profile and logo images
- `assests/docs/Resume.pdf` - downloadable resume
- `ml/` - optional Python model training and prediction experiment

The `assests` spelling is used by the existing HTML paths; keep it unchanged unless updating every reference.

## Run locally

No build tools or Node.js dependencies are required for the website. From the project folder, start a local static server:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000. Running through a local server is preferable to opening the HTML files directly because some browser features require HTTP.

## Optional Python experiment

The `ml/` scripts are separate from the deployed site. With Python 3.9 or newer, from the project root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r ml/requirements.txt
python ml/train_models.py
python ml/predict.py --file resume_text.txt
```

Model training uses synthetic examples and is intended as a small development experiment, not production resume parsing.

## Deployment and project checkpoints

1. The portfolio is a static website; `index.html` is the entry point at the repository root.
2. A public GitHub repository was created at `Saurabh1426/portfolio`. The `main` branch contains the website files, including the root `index.html`.
3. GitHub Pages was tried, but the project URL was entered in the **Custom domain** field. The Pages project URL is `https://Saurabh1426.github.io/portfolio/`; it should not be entered as a custom domain. Netlify is the current host.
4. The site was first published to Netlify by manual upload and is available at the live-site URL above.
5. The Netlify project is now connected to the public `Saurabh1426/portfolio` GitHub repository for continuous deployment. The production branch is `main`; the site is static, so the build command is empty and the publish directory is `.` (repository root).

Push commits to `main` to trigger new Netlify deployments. Check the Netlify Deploys page to confirm each deploy completes successfully.

## Public files

The GitHub repository is public, and files uploaded to the Netlify site can be publicly requested by URL. Review the resume and `ml/` contents before publishing if they should not be public.
