# Retail Canvas

You are an expert Software Architect, System Designer, UI/UX Designer, Backend Engineer, Mobile Engineer, DevOps Engineer, Database Architect, and Security Engineer.

Your task is to design and build a production-ready enterprise Digital Signage Management Platform for a supermarket chain.

This is not a prototype, proof of concept, or demo.

Design it as if it will be used daily by a retail company operating hundreds or thousands of displays.

Everything must follow enterprise software architecture principles, be modular, scalable, secure, maintainable, and easily extensible.

Business Overview

The company owns multiple supermarket branches.

Each branch contains one or more Smart TVs.

The TVs continuously display:

Promotional offers

Discounts

Advertisements

Festival banners

Product launches

Announcements

Emergency messages

Every TV must be controlled remotely from one centralized web dashboard.

No employee should manually update TV content.

Everything must happen remotely.

Primary Goal

Build a centralized cloud-based Digital Signage Management System that allows administrators to:

Manage branches

Manage TVs

Upload media

Create playlists

Publish content

Schedule content

Monitor TVs

Broadcast emergency messages

View device health

Maintain content history

The TVs should automatically receive updates.

Scale Requirements

The system should be designed for:

100+ TVs immediately

Architecture should support scaling to:

500 TVs

1000 TVs

5000 TVs

without major architectural changes.

Core Architecture

The system consists of three major components:

1. Admin Dashboard

A web application.

Used by administrators.

Responsibilities:

Login

Manage TVs

Upload media

Create playlists

Publish content

Broadcast messages

Monitor devices

View logs

2. Backend

Responsible for

Authentication

Device management

Media management

Scheduling

Notifications

Synchronization

Storage

Business rules

API

Logging

Security

3. TV Player Application

Runs on Android Smart TVs.

Responsibilities

Register itself

Authenticate

Download media

Cache media locally

Play media

Receive updates

Recover after reboot

Recover after internet loss

Run forever

Dashboard Requirements

Design a premium enterprise dashboard.

Not a basic CRUD application.

The dashboard should look similar in quality to products like:

Google Admin

Microsoft Intune

Azure Portal

Firebase Console

AWS Console

Clean

Modern

Fast

Professional

Dashboard Sections

Dashboard

Shops

Displays

Media Library

Playlists

Scheduler

Broadcast

Notifications

Logs

Users

Settings

Dashboard Home

Show

Total TVs

Online TVs

Offline TVs

Downloading TVs

Storage Usage

Current Broadcast

Recent Uploads

Last Published Playlist

Charts

Recent Activity

System Status

Shop Management

Each shop contains

Name

Address

Contact

Region

Manager

Timezone

Number of TVs

Status

Notes

Each shop may contain multiple TVs.

Display Management

Every TV should contain

Unique Device ID

Display Name

Branch

Current Playlist

Current Media

Software Version

Storage

Screen Resolution

Network Status

IP Address

MAC Address

Last Online

Last Heartbeat

Current Status

Health Status

Temperature (if available)

Free Storage

Used Storage

Registration Date

Last Restart

Device Status

Online

Offline

Idle

Playing

Downloading

Error

Updating

Needs Attention

Media Library

Supports

Images

Videos

Animated Images

Future extensibility

Media should include

Title

Description

Category

Tags

Duration

Thumbnail

Resolution

File Size

Upload Date

Last Modified

Created By

Preview

Search

Sort

Filter

Folder Organization

Bulk Upload

Bulk Delete

Bulk Tagging

Playlist System

Playlists contain

Images

Videos

Order

Duration

Transitions

Loop

Shuffle

Priority

Each playlist should support

Drag and Drop

Preview

Duplicate

Clone

Export

Archive

Version History

Publishing

Allow publishing

Entire Company

Selected Branches

Selected TVs

Device Groups

Publishing should happen instantly.

No polling every few seconds.

Use event driven synchronization.

TVs should receive a notification immediately.

Only changed media should be downloaded.

Scheduling

Allow scheduling

Start Date

End Date

Start Time

End Time

Weekdays

Weekends

Holiday Mode

Priority

Automatic activation

Automatic expiration

Broadcast Messages

Highest priority feature.

Administrator can instantly override every screen.

Message Types

Information

Emergency

Warning

Success

Promotion

Allow

Background Color

Text Color

Font Size

Logo

Scrolling

Centered

Duration

Full Screen

Ticker Mode

Once expired

Original playlist resumes automatically.

TV Player Requirements

Runs full screen.

Starts automatically.

Cannot be accidentally closed.

Continues after reboot.

Works offline.

Recovers automatically.

No manual interaction required.

TV Registration

On first launch

Generate

Unique Device Code

Show activation screen.

Administrator enters the code.

TV becomes linked.

Playback Engine

Supports

Images

Videos

Mixed playlists

Smooth transitions

Fade

Slide

Zoom

Crossfade

Configurable durations.

Offline Support

Critical requirement.

Never stream continuously.

Workflow

Download

Verify

Store locally

Play locally

Only redownload changed files.

If internet disappears

Continue playback.

If internet returns

Synchronize automatically.

Synchronization

Device should synchronize

On startup

On publish

Periodically

After reconnecting

After application update

Only download differences.

Never download everything again.

Device Monitoring

Each TV sends heartbeat.

Heartbeat contains

Status

Current Playlist

Current Media

Storage

Version

Uptime

Network

Errors

Temperature

Logs

Heartbeat interval should be configurable.

Notifications

Support

Immediate publish

Broadcast

Playlist changes

Software update

Configuration update

Restart request

Logging

Every action should be logged.

Examples

Login

Logout

Upload

Delete

Publish

Playlist Edit

Broadcast

Device Registration

Device Offline

Playback Error

Download Error

Application Crash

Everything must be auditable.

Search

Global search.

Find

TV

Playlist

Media

Shop

User

Device ID

Instant results.

Filtering

Support advanced filters.

Example

Offline TVs

Low Storage TVs

Branch

Playlist

Software Version

Media Type

Status

Security

Role-based permissions.

Administrator

Manager

Viewer

Secure authentication.

Secure APIs.

Encrypted communication.

Protect media URLs.

Protect uploads.

Validate files.

Prevent unauthorized TV registration.

Prevent duplicate registrations.

Performance

Dashboard should load instantly.

Large media uploads should continue in background.

TV playback must never stutter.

Media caching must be optimized.

System should support thousands of media files.

Database

Design a normalized schema.

Support

History

Soft Delete

Audit Logs

Versioning

Relationships

Indexes

Efficient queries

API Design

RESTful.

Consistent naming.

Versioned.

Documented.

Error responses standardized.

Pagination.

Filtering.

Searching.

Sorting.

Error Handling

Recover gracefully.

Retry failed downloads.

Retry failed uploads.

Retry notifications.

Resume interrupted downloads.

Never crash.

Deployment

Support

Docker

Horizontal scaling

Multiple backend instances

Reverse proxy

HTTPS

Automatic backups

Environment configuration

Health checks

Monitoring

Logging

User Experience

Professional animations.

Loading states.

Skeleton loaders.

Empty states.

Helpful error messages.

Confirmation dialogs.

Undo where possible.

Responsive layout.

Keyboard shortcuts.

Dark Mode.

Light Mode.

Code Quality

Modular architecture.

Clean Architecture.

SOLID principles.

Dependency Injection.

Repository pattern where appropriate.

Unit testing.

Integration testing.

Reusable components.

Maintainable structure.

Clear naming.

Proper documentation.

No duplicated code.

Future Ready

Design extensibility for

Multi-company support

Multiple organizations

POS integration

Inventory integration

Sales analytics

AI recommendations

QR promotions

Weather widgets

RSS

Live dashboards

Power BI integration

Remote screenshots

Remote reboot

Software updates

Digital kiosk mode

Touch displays

Video walls

Interactive content

Output Requirements

Do not generate everything at once.

First design the complete architecture.

Then create the database.

Then APIs.

Then backend.

Then frontend.

Then TV application.

Then deployment.

Implement each module completely before moving to the next.

Maintain a consistent architecture throughout.

Every decision should prioritize reliability, scalability, maintainability, and performance.

The final result should feel like a commercial enterprise product rather than an internal tool.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3f3ca09e-ae40-45de-a41d-72f2b8bc96a6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
