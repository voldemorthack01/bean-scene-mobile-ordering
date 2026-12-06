const express = require('express')
const {
  getAllStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff
} = require('../controllers/staffController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateToken, requireManager)

/**
 * @swagger
 * /api/staff:
 *   get:
 *     tags:
 *       - Staff
 *     summary: List all staff and manager accounts (Manager only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of staff accounts without password hashes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 staff:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/StaffUser'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', getAllStaff)

/**
 * @swagger
 * /api/staff/{id}:
 *   get:
 *     tags:
 *       - Staff
 *     summary: Get a single staff or manager account by ID (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Staff user MongoDB ObjectId
 *     responses:
 *       200:
 *         description: Staff member profile DTO
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 staffMember:
 *                   $ref: '#/components/schemas/StaffUser'
 *       400:
 *         description: Invalid staff ID format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Staff account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', getStaffById)

/**
 * @swagger
 * /api/staff:
 *   post:
 *     tags:
 *       - Staff
 *     summary: Create a new staff or manager account (Manager only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Noah
 *               lastName:
 *                 type: string
 *                 example: Patel
 *               email:
 *                 type: string
 *                 format: email
 *                 example: noah.patel@beanscene.com.au
 *               password:
 *                 type: string
 *                 format: password
 *                 example: WaiterPass!9
 *               role:
 *                 type: string
 *                 enum: ['Staff', 'Manager']
 *                 example: Staff
 *               isActive:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       201:
 *         description: Staff account created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 staffMember:
 *                   $ref: '#/components/schemas/StaffUser'
 *       400:
 *         description: Validation or password policy failure
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', createStaff)

/**
 * @swagger
 * /api/staff/{id}:
 *   put:
 *     tags:
 *       - Staff
 *     summary: Update an existing staff or manager account by ID (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Staff user MongoDB ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Noah
 *               lastName:
 *                 type: string
 *                 example: Patel
 *               email:
 *                 type: string
 *                 format: email
 *                 example: noah.patel@beanscene.com.au
 *               password:
 *                 type: string
 *                 format: password
 *                 example: NewStrongPass!2
 *               role:
 *                 type: string
 *                 enum: ['Staff', 'Manager']
 *                 example: Staff
 *               isActive:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Staff account updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 staffMember:
 *                   $ref: '#/components/schemas/StaffUser'
 *       400:
 *         description: Invalid ID, validation error, or password policy failure
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Staff account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/:id', updateStaff)

/**
 * @swagger
 * /api/staff/{id}:
 *   delete:
 *     tags:
 *       - Staff
 *     summary: Delete a staff account by ID (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Staff user MongoDB ObjectId
 *     responses:
 *       200:
 *         description: Staff account deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Staff account deleted successfully
 *                 id:
 *                   type: string
 *                   example: 67a1b2c3d4e5f60012345678
 *       400:
 *         description: Invalid ID or attempted self-deletion
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Manager role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Staff account not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:id', deleteStaff)

module.exports = router
