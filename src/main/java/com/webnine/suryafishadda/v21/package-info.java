/**
 * V2.1 features - same rule as V2.0: each one is its own small package ("microservice") with a plain-Java core, a
 * Spring service / controller and JUnit tests; old classes get only hook-up lines marked {@code V2.1}.
 * <ul>
 *   <li>{@code bulkpay} - bulk orders (more than 10 plates) are paid first; the one-time Rs 1 UPI check that unlocks the
 *       full-amount UPI QR code; payment success / failure SMS (GET /api/v21/upi, /api/admin/v21/**)</li>
 * </ul>
 */
package com.webnine.suryafishadda.v21;
