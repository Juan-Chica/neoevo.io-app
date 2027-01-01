# Phase 22A – EVO virtual receptionist

Review branch only. The production release through Phase 21 is unchanged.

EVO is a low-poly, illuminated touchscreen kiosk between the display shelf and workstation. It requires no new GLB downloads, external fonts, audio, API service, or point lights. It uses the existing demand-rendered canvas, camera rail, monitor applications, showroom, shelf, and phone.

## Review checklist

1. Enter the office and choose **Meet EVO, your virtual receptionist** on the welcome dialog, or choose **Meet EVO** in the office controls. The 3D kiosk is also clickable; keyboard shortcut **5** opens it from the regular navigation controls.
2. EVO offers eight topics. Select one to read a curated reply; only the explicit destination button moves the camera. **Choose another topic** returns to the menu.
3. Check Websites → Services; Business systems → Dashboard; AI automations → Demo; Service packages → Packages; See our work → lounge showroom; About NeoEvo → shelf/logo; Book consultation → center monitor calendar; Contact → center monitor form or desk phone.
4. **Back to EVO** returns to the previous topic, without losing existing monitor draft or demo data. The reception close button / Escape returns to the overview.
5. Test narrow/mobile and short landscape layouts: the screen opens a focused readable dialog inside the office if the projected physical display is too small. Existing accessible 2D view is unchanged; the guided tour remains six stops.
6. Verify booking opens without submitting, contact opens without sending, and phone opens without dialing. Real contact/booking actions still require the visitor's own explicit confirmation in the existing applications.

## Scope and privacy

Phase 22A is a preset-response navigation experience, **not a connected AI model**. It never accepts free text, records a conversation, collects contact details, sends email, creates a booking, or places a call itself. Topic selection and return state live in React memory only. Existing monitor and analytics behaviors remain unchanged; reception is not an analytics event code. No new backend, database migration, production secrets, AI costs, or permission changes. Phase 22B will separately add AI with controlled knowledge and secure server-side credentials.
