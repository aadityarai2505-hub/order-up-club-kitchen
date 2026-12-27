# Order Up!

A kitchen-inspired project board for a club preparing an event. Tasks are called orders, teammates are chefs, and completed work is served.

## Run locally

Install Node.js 18 or newer. No packages or API keys are needed.

```sh
npm start
```

Open [http://localhost:5173](http://localhost:5173). You can also serve the files with any static web host. Use a local web server because the app uses JavaScript modules.

## Using the board

- Drag a ticket between sections on desktop, or use its **Move** menu on any screen.
- Select **New order** to add a title, deadline, priority and chef.
- Use the pencil on a ticket to edit or delete it.
- Search orders or filter by chef and priority. Overdue unfinished orders are marked.
- Add teammates under **Kitchen crew**. The summary updates as orders move.
- Use **Change event details** to rename the event and set its date and location.
- Changes stay in the current browser using localStorage. Each browser has its own board.

The first visit starts with example event orders. Edit or delete them to make the board your own.

## The secret ingredient

The event weather card uses [Open-Meteo](https://open-meteo.com/en/docs) to show the daily maximum precipitation probability and temperature for the event location and date. This helps the club decide whether to arrange a covered venue. The [geocoding API](https://open-meteo.com/en/docs/geocoding-api) finds locations in **Change event details**.

The default example is Vellore, India, two days from the first visit. Forecasts cover the next 16 days. If the service is unavailable, the card offers a retry and the board continues to work. Open-Meteo's public non-commercial API is used without a key.

## Screenshots

![Order Up kitchen board and weather card](docs/screenshots/board.png)

![Order tickets and kitchen crew](docs/screenshots/crew.png)

## Tests

```sh
npm test
```

The tests cover validation, summaries, overdue orders, forecast selection and API failures. The application is plain HTML, CSS and JavaScript. The development server uses Node's built-in HTTP module.
