const express = require('express')
const {
  getAllMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
} = require('../controllers/menuItemController')
const { authenticateToken, requireManager } = require('../middleware/authMiddleware')

const router = express.Router()

/**
 * @swagger
 * /api/menu-items:
 *   get:
 *     tags:
 *       - Menu Items
 *     summary: List and filter menu items
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         required: false
 *         schema:
 *           type: string
 *         description: Filter by category ObjectId or exact category name (e.g. Entrées)
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         description: Case-insensitive search across item name and description
 *       - in: query
 *         name: available
 *         required: false
 *         schema:
 *           type: string
 *           enum: ['true', 'false']
 *         description: Filter by availability status
 *     responses:
 *       200:
 *         description: Filtered list of menu items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menuItems:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MenuItem'
 *       400:
 *         description: Invalid query parameter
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
 */
router.get('/', authenticateToken, getAllMenuItems)

/**
 * @swagger
 * /api/menu-items/{id}:
 *   get:
 *     tags:
 *       - Menu Items
 *     summary: Get a single menu item by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Menu item MongoDB ObjectId
 *     responses:
 *       200:
 *         description: Menu item details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menuItem:
 *                   $ref: '#/components/schemas/MenuItem'
 *       400:
 *         description: Invalid menu item ID format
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
 *       404:
 *         description: Menu item not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', authenticateToken, getMenuItemById)

/**
 * @swagger
 * /api/menu-items:
 *   post:
 *     tags:
 *       - Menu Items
 *     summary: Create a new menu item (Manager only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - price
 *               - categoryId
 *             properties:
 *               name:
 *                 type: string
 *                 example: Grilled Barramundi
 *               description:
 *                 type: string
 *                 example: Pan-seared barramundi fillet with lemon herb butter and seasonal greens
 *               price:
 *                 type: number
 *                 format: float
 *                 example: 32.5
 *               categoryId:
 *                 type: string
 *                 example: 67a1b2c3d4e5f60012345601
 *               photoUrl:
 *                 type: string
 *                 example: ''
 *               dietaryFlags:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: ['Gluten Free', 'Vegetarian', 'Vegan', 'Dairy Free', 'Nut Allergen']
 *                 example: ['Gluten Free']
 *               isAvailable:
 *                 type: boolean
 *                 example: true
 *               metadata:
 *                 type: object
 *                 properties:
 *                   prepTimeMins:
 *                     type: integer
 *                     example: 18
 *                   spiceLevel:
 *                     type: string
 *                     enum: ['None', 'Mild', 'Medium', 'Hot']
 *                     example: Mild
 *     responses:
 *       201:
 *         description: Menu item created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menuItem:
 *                   $ref: '#/components/schemas/MenuItem'
 *       400:
 *         description: Validation error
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
 *         description: Referenced category not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', authenticateToken, requireManager, createMenuItem)

/**
 * @swagger
 * /api/menu-items/{id}:
 *   put:
 *     tags:
 *       - Menu Items
 *     summary: Update an existing menu item by ID (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Menu item MongoDB ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Grilled Barramundi
 *               description:
 *                 type: string
 *                 example: Updated description and sides
 *               price:
 *                 type: number
 *                 format: float
 *                 example: 34.0
 *               categoryId:
 *                 type: string
 *                 example: 67a1b2c3d4e5f60012345601
 *               photoUrl:
 *                 type: string
 *                 example: ''
 *               dietaryFlags:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: ['Gluten Free', 'Vegetarian', 'Vegan', 'Dairy Free', 'Nut Allergen']
 *                 example: ['Gluten Free']
 *               isAvailable:
 *                 type: boolean
 *                 example: false
 *               metadata:
 *                 type: object
 *                 properties:
 *                   prepTimeMins:
 *                     type: integer
 *                     example: 20
 *                   spiceLevel:
 *                     type: string
 *                     enum: ['None', 'Mild', 'Medium', 'Hot']
 *                     example: None
 *     responses:
 *       200:
 *         description: Menu item updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 menuItem:
 *                   $ref: '#/components/schemas/MenuItem'
 *       400:
 *         description: Invalid ID or validation error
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
 *         description: Menu item or referenced category not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/:id', authenticateToken, requireManager, updateMenuItem)

/**
 * @swagger
 * /api/menu-items/{id}:
 *   delete:
 *     tags:
 *       - Menu Items
 *     summary: Delete a menu item by ID (Manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Menu item MongoDB ObjectId
 *     responses:
 *       200:
 *         description: Menu item deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Menu item deleted successfully
 *                 id:
 *                   type: string
 *                   example: 67a1b2c3d4e5f60012345610
 *       400:
 *         description: Invalid menu item ID format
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
 *         description: Menu item not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:id', authenticateToken, requireManager, deleteMenuItem)

module.exports = router
