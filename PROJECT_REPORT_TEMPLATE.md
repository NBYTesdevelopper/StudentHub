# Student Event Hub Website Report

Replace this heading with your name and student number. The GitHub username is NBYTesdevelopper and the public repository link is https://github.com/NBYTesdevelopper/StudentHub.

## 1. Website Aim and Target Users

Student Event Hub is a website designed to help university students discover activities on campus. The target users are students, club members, sport teams, academic groups, and event organizers.

## 2. HTML Structure

The project uses separate HTML pages for the home page, event list, event details, dashboard, add event form, and about page. Each page contains a header, navigation menu, main content area, and footer.

## 3. CSS Styling and Design Choices

The CSS file controls colors, spacing, responsive grids, event cards, buttons, forms, and mobile navigation. The design uses clear contrast, organized sections, and readable typography so students can scan event information quickly.

## 4. JavaScript Usage

JavaScript is used to render event cards, search events, filter by category, open event details, register interest, save the student name, validate the add-event form, and store new events.

## 5. Database Usage or Data Handling

This project uses a SQLite database through a small Python server. The database contains tables for events, registrations, and profile information. When an organizer adds a new event, the information is inserted into the events table. When a student registers interest in an event, the event ID is stored in the registrations table.

## 6. Main Pages

The Home page introduces the project and shows featured events. The Events page lists all events and includes search and filter tools. The Event Details page shows complete information about one event. The Dashboard page shows registered events. The Add Event page allows organizers to create new events. The About page explains the project.

## 7. Navigation and User Experience

The navigation bar appears on every page, making it easy to move between the main sections. On smaller screens, the navigation changes into a menu button so the website remains usable on mobile devices.

## 8. Challenges and Solutions

One challenge was connecting the front-end pages to stored event data. The solution was to create API routes in Python that read from and write to the SQLite database. Another challenge was keeping the event list, event details page, dashboard, and add-event form consistent. The solution was to load the latest information from the same database instead of repeating the data on each page.

## 9. GitHub Information

GitHub username: NBYTesdevelopper

Public repository link: https://github.com/NBYTesdevelopper/StudentHub

## 10. Screenshot Explanations

Home page screenshot: This screenshot shows the first screen of the website, including the project name, introduction, navigation bar, and action buttons. This page is important because it explains the aim of the website and guides users to browse or add events.

Events page screenshot: This screenshot shows event cards, the search input, and the category filter. This page is important because it is the main place where students discover campus activities.

Event details screenshot: This screenshot shows full information about one event, including date, time, location, organizer, capacity, and registration button. This page is important because users need detailed information before deciding to attend.

Dashboard screenshot: This screenshot shows the student profile area and the registered events list. This page is important because it gives students one place to review the activities they selected.

Add Event screenshot: This screenshot shows the organizer form. This page is important because it gives clubs and organizers a direct way to publish new campus activities.
