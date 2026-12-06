const path = require('path')
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') })

const { connectDB, disconnectDB } = require('../config/db')
const StaffUser = require('../models/StaffUser')
const Category = require('../models/Category')
const MenuItem = require('../models/MenuItem')
const Order = require('../models/Order')
const SessionLog = require('../models/SessionLog')

const SALT_ROUNDS = 10

const CATEGORY_SEED = [
  { name: 'Entrées', description: 'Small plates and starters to begin the meal', displayOrder: 1 },
  { name: 'Mains', description: 'Signature Bean Scene plated main courses', displayOrder: 2 },
  { name: 'Desserts', description: 'House-made pastries and sweet finishes', displayOrder: 3 },
  { name: 'Drinks', description: 'Specialty espresso, teas, and cold beverages', displayOrder: 4 },
  { name: 'Sides', description: 'Shareable accompaniments and seasonal greens', displayOrder: 5 },
  { name: 'Specials', description: 'Chef seasonal features and limited dishes', displayOrder: 6 }
]

/**
 * Calculates the rounded total price for an array of order items.
 *
 * @param {Array<{ unitPrice: number, quantity: number }>} items - Order line items.
 * @returns {number} Rounded order total to 2 decimal places.
 */
function calculateOrderTotal (items) {
  const sum = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
  return Number(sum.toFixed(2))
}

/**
 * Populates MongoDB Atlas with initial Bean Scene staff, categories, menu items, and sample orders.
 * Clears existing records in those collections first so repeated runs remain idempotent.
 *
 * @returns {Promise<void>}
 */
async function seedDatabase () {
  await connectDB()

  try {
    await Promise.all([
      SessionLog.deleteMany({}),
      Order.deleteMany({}),
      MenuItem.deleteMany({}),
      Category.deleteMany({}),
      StaffUser.deleteMany({})
    ])

    const [managerHash, staffHash] = await Promise.all([
      bcrypt.hash('Manager@123!', SALT_ROUNDS),
      bcrypt.hash('Staff@123!', SALT_ROUNDS)
    ])

    const [managerUser, staffUser] = await StaffUser.insertMany([
      {
        firstName: 'Alex',
        lastName: 'Mercer',
        email: 'manager@beanscene.com.au',
        passwordHash: managerHash,
        role: 'Manager',
        isActive: true
      },
      {
        firstName: 'Sam',
        lastName: 'Taylor',
        email: 'staff@beanscene.com.au',
        passwordHash: staffHash,
        role: 'Staff',
        isActive: true
      }
    ])

    const categories = await Category.insertMany(CATEGORY_SEED)
    const categoryByName = new Map(categories.map((cat) => [cat.name, cat._id]))

    const menuItemsData = [
      {
        name: 'Escargot Tartlet',
        description: 'Baked puff pastry shell with garlic herb butter and parsley crumb',
        price: mongoose.Types.Decimal128.fromString('16.50'),
        categoryId: categoryByName.get('Entrées'),
        dietaryFlags: [],
        isAvailable: true,
        metadata: { prepTimeMins: 12, spiceLevel: 'None' }
      },
      {
        name: 'Entrée Bruschetta Trio',
        description: 'Charred sourdough topped with heirloom tomato, basil oil, and balsamic glaze',
        price: mongoose.Types.Decimal128.fromString('14.00'),
        categoryId: categoryByName.get('Entrées'),
        dietaryFlags: ['Vegetarian', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 8, spiceLevel: 'None' }
      },
      {
        name: 'Grilled Barramundi',
        description: 'Wild-caught barramundi fillet with lemon myrtle oil, fennel slaw, and capers',
        price: mongoose.Types.Decimal128.fromString('32.50'),
        categoryId: categoryByName.get('Mains'),
        dietaryFlags: ['Gluten Free', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 18, spiceLevel: 'Mild' }
      },
      {
        name: 'Spicy Peri-Peri Chicken',
        description: 'Free-range half chicken marinated in smoky chilli, garlic, and citrus',
        price: mongoose.Types.Decimal128.fromString('28.00'),
        categoryId: categoryByName.get('Mains'),
        dietaryFlags: ['Gluten Free', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 20, spiceLevel: 'Hot' }
      },
      {
        name: 'Éclair au Chocolat',
        description: 'Crisp choux pastry filled with dark chocolate ganache and cocoa glaze',
        price: mongoose.Types.Decimal128.fromString('13.50'),
        categoryId: categoryByName.get('Desserts'),
        dietaryFlags: ['Vegetarian'],
        isAvailable: true,
        metadata: { prepTimeMins: 6, spiceLevel: 'None' }
      },
      {
        name: 'Crème Brûlée',
        description: 'Madagascar vanilla bean custard finished with a caramelised sugar crust',
        price: mongoose.Types.Decimal128.fromString('14.50'),
        categoryId: categoryByName.get('Desserts'),
        dietaryFlags: ['Gluten Free', 'Vegetarian'],
        isAvailable: true,
        metadata: { prepTimeMins: 8, spiceLevel: 'None' }
      },
      {
        name: 'Espresso Romano',
        description: 'Double-shot Bean Scene house roast espresso served with fresh lemon zest',
        price: mongoose.Types.Decimal128.fromString('5.50'),
        categoryId: categoryByName.get('Drinks'),
        dietaryFlags: ['Gluten Free', 'Vegan', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 3, spiceLevel: 'None' }
      },
      {
        name: 'Iced Matcha Oat Latte',
        description: 'Ceremonial grade Uji matcha whisked over ice with creamy oat milk',
        price: mongoose.Types.Decimal128.fromString('7.00'),
        categoryId: categoryByName.get('Drinks'),
        dietaryFlags: ['Gluten Free', 'Vegan', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 4, spiceLevel: 'None' }
      },
      {
        name: 'Truffle Parmesan Fries',
        description: 'Hand-cut shoestring potatoes tossed in white truffle oil and aged parmesan',
        price: mongoose.Types.Decimal128.fromString('11.50'),
        categoryId: categoryByName.get('Sides'),
        dietaryFlags: ['Gluten Free', 'Vegetarian'],
        isAvailable: true,
        metadata: { prepTimeMins: 10, spiceLevel: 'None' }
      },
      {
        name: 'Charred Broccolini',
        description: 'Wood-grilled broccolini with chilli flakes, lemon, and toasted flaked almonds',
        price: mongoose.Types.Decimal128.fromString('12.00'),
        categoryId: categoryByName.get('Sides'),
        dietaryFlags: ['Gluten Free', 'Vegan', 'Dairy Free', 'Nut Allergen'],
        isAvailable: true,
        metadata: { prepTimeMins: 9, spiceLevel: 'Mild' }
      },
      {
        name: 'Saffron Seafood Risotto',
        description: 'Carnaroli rice simmered with Tiger prawns, squid, mussels, and saffron stock',
        price: mongoose.Types.Decimal128.fromString('34.00'),
        categoryId: categoryByName.get('Specials'),
        dietaryFlags: ['Gluten Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 22, spiceLevel: 'Mild' }
      },
      {
        name: 'Harissa Lamb Cutlets',
        description: 'Chargrilled Victorian lamb cutlets glazed in spiced rose harissa',
        price: mongoose.Types.Decimal128.fromString('36.50'),
        categoryId: categoryByName.get('Specials'),
        dietaryFlags: ['Gluten Free', 'Dairy Free'],
        isAvailable: true,
        metadata: { prepTimeMins: 18, spiceLevel: 'Medium' }
      }
    ]

    const menuItems = await MenuItem.insertMany(menuItemsData)
    const itemByName = new Map(menuItems.map((item) => [item.name, item]))

    const buildLineItem = (name, quantity, dietaryNotes = '', specialRequest = '') => {
      const doc = itemByName.get(name)
      return {
        menuItemId: doc._id,
        name: doc.name,
        unitPrice: Number(doc.price.toString()),
        quantity,
        dietaryNotes,
        specialRequest
      }
    }

    const sampleOrderSpecs = [
      {
        tableNumber: 'M2',
        status: 'in-progress',
        notes: 'Guest has a mild onion sensitivity',
        createdBy: staffUser._id,
        items: [
          buildLineItem('Entrée Bruschetta Trio', 2, 'Dairy Free', 'Light balsamic glaze'),
          buildLineItem('Espresso Romano', 2)
        ]
      },
      {
        tableNumber: 'O5',
        status: 'in-progress',
        notes: 'Serve drinks immediately',
        createdBy: staffUser._id,
        items: [
          buildLineItem('Spicy Peri-Peri Chicken', 1, '', 'Extra chilli sauce on the side'),
          buildLineItem('Truffle Parmesan Fries', 1),
          buildLineItem('Iced Matcha Oat Latte', 2, 'Vegan')
        ]
      },
      {
        tableNumber: 'B3',
        status: 'in-progress',
        notes: 'Anniversary table on balcony',
        createdBy: managerUser._id,
        items: [
          buildLineItem('Saffron Seafood Risotto', 1, 'Gluten Free', 'No mussels if possible'),
          buildLineItem('Éclair au Chocolat', 2, '', 'Hold desserts until mains cleared')
        ]
      },
      {
        tableNumber: 'M7',
        status: 'completed',
        notes: 'All dishes delivered together',
        createdBy: staffUser._id,
        items: [
          buildLineItem('Grilled Barramundi', 2, 'Gluten Free'),
          buildLineItem('Charred Broccolini', 1, 'Nut Allergen', 'No almonds due to allergy'),
          buildLineItem('Crème Brûlée', 1)
        ]
      }
    ]

    const ordersToCreate = sampleOrderSpecs.map((spec) => ({
      ...spec,
      totalPrice: calculateOrderTotal(spec.items)
    }))

    // Order.create runs schema pre('validate') hooks so `area` is auto-derived from `tableNumber`
    const createdOrders = await Order.create(ordersToCreate)

    console.log(
      `Seeded ${[managerUser, staffUser].length} staff users, ` +
      `${categories.length} categories, ${menuItems.length} menu items, ` +
      `and ${createdOrders.length} orders.`
    )
  } finally {
    await disconnectDB()
  }
}

seedDatabase().catch((err) => {
  console.error('Database seed failed:', err.message)
  process.exit(1)
})
