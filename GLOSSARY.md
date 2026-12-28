# KomyuTac

A commute guide for jeepney and multicab commuters in Tacloban City: which ride to take, where to get on and off, and the fare. These are the words for its routes and fares.

## Language

**Route plan**:
The official list of the city's 20 routes, with the streets, length, vehicle size and number of approved units of each one. Its full name is the Local Public Transport Route Plan (LPTRP). It shows what is approved, not what runs today, and it has no fares.
_Avoid_: LPTRP guide

**Fare guide**:
An LTFRB document for one route and one **vehicle type**, which lists the landmarks and the km between them. Fares are computed from those km.
_Avoid_: Fare matrix, landmark fare matrix, fare-landmark matrix

**Landmark**:
A place that a **fare guide** lists, with its km from the start of the route. It keeps its km and its fares even when nobody knows where it is on the map.
_Avoid_: Fare-landmark, stop (units also stop between landmarks)

**Route line**:
The path of a route that we draw on the map, along the streets of the **route plan**. No official document has one, so only its length and its **landmarks** can be compared with them.
_Avoid_: Own line, traced line

**Stand-in pin**:
The point of the **route line** at the km of a **landmark** that has no pin, between the pinned landmarks either side. The app uses it only to find a wrong-way trip and its walk, and to end the stretch of a ride that the map draws. It is never saved, never shown on the map as a pin and never used for a fare.
_Avoid_: Estimated pin, fake pin

**Short stretch**:
A part of a route, from one **landmark** to a later one, where the **fare guide** gives more km than the streets of the **route plan** hold. The guide's km and fares stay, the **route line** stays on the streets, and the route carries a flag (ADR 0026).
_Avoid_: Gap, missing km

**Long stretch**:
The opposite of a **short stretch**: the streets of the **route plan** hold more km than the **fare guide** gives, from one **landmark** to a later one. The guide's km and fares stay, and the route carries a flag (ADR 0032).
_Avoid_: Detour, which suggests that the units leave the route

**Same road**:
Two or more **route plan** names for one road on the map, such as "Don Julio Street" and "V&G Don Julio Street". The line checks take them as one street, and the route carries a flag (ADR 0027).
_Avoid_: Alias, which suggests the names are interchangeable everywhere

**Crossed street**:
A street that the **route plan** lists at a place where the **route line** only crosses it at a junction. The line checks leave that one listing out, and the route carries a flag (ADR 0027).
_Avoid_: Skipped street

**Passed place**:
A place that the **route plan** lists between the two terminals of a route, where the units go in and come out again, such as the New Bus Terminal on route 4. The line checks take it as a point that the **route line** must pass, not as a street (ADR 0029).
_Avoid_: Stop, which is a landmark of the fare guide

**One-way plan length**:
A length in the **route plan** that a person decided covers one way only. The checks take twice that length, and the route carries a flag (ADR 0030). The units still carry passengers both ways.
_Avoid_: One-way route

**Rate**:
The price that LTFRB sets for one **vehicle type** from a start date: a base fare for the first 4 km, then an amount for each km. A **fare guide** gives the km, and the rate turns them into pesos.
_Avoid_: Fare table, which is the printed list of fares at one rate

**Vehicle type**:
What kind of jeepney it is for fares: traditional, aircon modern or non-aircon modern. The "Class 1" and "Class 2" of the **route plan** are sizes, not vehicle types.
_Avoid_: Fare class, PUJ class

**Trip option**:
One way to make a trip that has its own fare. A direct option is one route with one **vehicle type** that has both a **fare guide** and a current **rate**.
_Avoid_: Result, alternative
