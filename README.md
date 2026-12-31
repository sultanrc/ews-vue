# Early Warning System (EWS)

This repository holds the latest version of the Early Warning System (EWS), a web application built to monitor temperature, humidity, and fire anomalies in server rooms. The system watches incoming sensor readings and alerts the IT team via email whenever conditions cross safe limits—specifically when temperatures exceed 30°C, humidity rises above 80%, or a fire anomaly is detected.

## Architecture & Tech Stack

In the full hardware pipeline, a DHT11 sensor and a flame sensor collect environmental readings through an ESP8266 (NodeMCU), which forwards the data to Node-RED for processing, database logging, and email notifications. The web dashboard in this repository is built with Vue 3, TypeScript, and Tailwind CSS v4 on the frontend, backed by an Express.js API connected to Supabase. Historical trends are rendered with Chart.js, while the table view supports search, date filtering, and formatted PDF report exports using jsPDF and jspdf-autotable.

## Live Demo & Fallback Behavior

To keep the dashboard usable during demos even when the free-tier Supabase database is paused or offline, the frontend implements a fallback data layer. On load, it tries to fetch logs from the backend with a short timeout; if the database cannot be reached, the app automatically switches to a local `data.json` dataset and reflects the state via a status badge in the UI. A built-in sensor simulator is also included on the dashboard so you can trigger overheat, high-humidity, or fire alerts manually and see the charts, warning banners, and table logs update in real time.

## Running Locally

Install the dependencies in the root, `frontend`, and `backend` directories, configure your Supabase credentials in the backend environment file if you want to use a live database, and run `npm run dev` from the root folder. Both the frontend and backend servers will start together in a single terminal session.

## Previous Versions

If you are looking for how this project started, the earlier iterations are archived in separate repositories: the [previous web-based EWS](#) and the [original ESP8266 & Arduino version](#).