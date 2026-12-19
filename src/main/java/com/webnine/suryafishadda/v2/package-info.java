/**
 * V2.0 features - each one is a small, self-contained "microservice" package with its own controller, service,
 * plain-Java core and JUnit tests. They share nothing with each other and do not change any V1.x class:
 * <ul>
 *   <li>{@code narration} - what the voice reads about the menu on the Order screen (GET /api/v2/narration/menu)</li>
 *   <li>{@code keyboard}  - phonetic typing maps and on-screen keys per language (GET /api/v2/keyboard/{lang})</li>
 *   <li>{@code aquarium}  - the swimming menu creatures of the live aquarium (GET /api/v2/aquarium)</li>
 *   <li>{@code launcher}  - opens the app in ONE fresh Microsoft Edge window (GET /api/v2/edge/open, this PC only)</li>
 * </ul>
 * Rule: a fix for one feature stays inside its own package; the plain-Java core classes have no Spring in them so they are
 * quick to unit-test.
 */
package com.webnine.suryafishadda.v2;
