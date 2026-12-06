const path = require('path')
const swaggerJsdoc = require('swagger-jsdoc')

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Bean Scene Mobile Ordering REST API',
    version: '1.0.0',
    description:
      'Internal staff-only REST API for the Bean Scene Mobile Ordering System. ' +
      'Supports JWT authentication, role-based access control (Staff and Manager), ' +
      'menu categories, menu items, table orders across Main/Outside/Balcony areas, ' +
      'staff management, and aggregated order reporting.'
  },
  servers: [
    {
      url: '/',
      description: 'Current server (local or deployed)'
    }
  ],
  tags: [
    { name: 'Health', description: 'Service and database status' },
    { name: 'Auth', description: 'Staff authentication and current user profile' },
    { name: 'Categories', description: 'Menu category management' },
    { name: 'Menu Items', description: 'Menu item catalogue and filtering' },
    { name: 'Orders', description: 'Table ordering and kitchen workflow' },
    { name: 'Staff', description: 'Staff account administration (Manager only)' },
    { name: 'Reports', description: 'Order activity analytics (Manager only)' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter the JWT returned by POST /api/auth/login'
      }
    },
    schemas: {
      StaffUser: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '67a1b2c3d4e5f60012345678' },
          firstName: { type: 'string', example: 'Mia' },
          lastName: { type: 'string', example: 'Chen' },
          email: { type: 'string', format: 'email', example: 'manager@beanscene.com.au' },
          role: { type: 'string', enum: ['Staff', 'Manager'], example: 'Manager' },
          isActive: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time', example: '2026-03-01T08:30:00.000Z' }
        }
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '67a1b2c3d4e5f60012345601' },
          name: { type: 'string', example: 'Entrées' },
          description: { type: 'string', example: 'Light starters and share plates' },
          displayOrder: { type: 'integer', example: 1 }
        }
      },
      MenuItem: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '67a1b2c3d4e5f60012345610' },
          name: { type: 'string', example: 'Smoked Salmon Bruschetta' },
          description: {
            type: 'string',
            example: 'Sourdough toast topped with Tasmanian smoked salmon, capers, and dill cream cheese'
          },
          price: { type: 'number', format: 'float', example: 18.5 },
          categoryId: { type: 'string', nullable: true, example: '67a1b2c3d4e5f60012345601' },
          categoryName: { type: 'string', example: 'Entrées' },
          photoUrl: { type: 'string', example: '' },
          dietaryFlags: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['Gluten Free', 'Vegetarian', 'Vegan', 'Dairy Free', 'Nut Allergen']
            },
            example: []
          },
          isAvailable: { type: 'boolean', example: true },
          metadata: {
            type: 'object',
            properties: {
              prepTimeMins: { type: 'integer', example: 10 },
              spiceLevel: {
                type: 'string',
                enum: ['None', 'Mild', 'Medium', 'Hot'],
                example: 'None'
              }
            }
          },
          createdAt: { type: 'string', format: 'date-time', example: '2026-03-01T08:30:00.000Z' }
        }
      },
      OrderItem: {
        type: 'object',
        properties: {
          menuItemId: { type: 'string', nullable: true, example: '67a1b2c3d4e5f60012345610' },
          name: { type: 'string', example: 'Smoked Salmon Bruschetta' },
          unitPrice: { type: 'number', format: 'float', example: 18.5 },
          quantity: { type: 'integer', minimum: 1, example: 2 },
          dietaryNotes: { type: 'string', example: 'No capers' },
          specialRequest: { type: 'string', example: 'Serve with starter plates' }
        }
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '67a1b2c3d4e5f60012345620' },
          tableNumber: {
            type: 'string',
            pattern: '^(M|O|B)([1-9]|10)$',
            example: 'M4'
          },
          area: { type: 'string', enum: ['Main', 'Outside', 'Balcony'], example: 'Main' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/OrderItem' }
          },
          notes: { type: 'string', example: 'Birthday table — bring candles with dessert' },
          status: { type: 'string', enum: ['in-progress', 'completed'], example: 'in-progress' },
          totalPrice: { type: 'number', format: 'float', example: 37.0 },
          createdBy: { type: 'string', nullable: true, example: '67a1b2c3d4e5f60012345678' },
          createdByName: { type: 'string', example: 'Liam Taylor' },
          createdAt: { type: 'string', format: 'date-time', example: '2026-03-01T12:15:00.000Z' }
        }
      },
      OrderReport: {
        type: 'object',
        properties: {
          totalOrders: { type: 'integer', example: 24 },
          inProgressCount: { type: 'integer', example: 5 },
          completedCount: { type: 'integer', example: 19 },
          totalRevenue: { type: 'number', format: 'float', example: 1428.5 },
          byArea: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                area: { type: 'string', enum: ['Main', 'Outside', 'Balcony'], example: 'Main' },
                orderCount: { type: 'integer', example: 12 },
                revenue: { type: 'number', format: 'float', example: 745.0 }
              }
            }
          },
          byCategory: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                categoryId: { type: 'string', nullable: true, example: '67a1b2c3d4e5f60012345601' },
                categoryName: { type: 'string', example: 'Mains' },
                itemCount: { type: 'integer', example: 31 },
                revenue: { type: 'number', format: 'float', example: 812.5 }
              }
            }
          }
        }
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Validation or request error message' },
          errors: {
            type: 'array',
            items: { type: 'string' },
            example: ['Password must contain at least one uppercase letter']
          }
        }
      }
    }
  }
}

const swaggerOptions = {
  definition: swaggerDefinition,
  apis: [
    path.join(__dirname, '../app.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/*.js').replace(/\\/g, '/')
  ]
}

/**
 * Generates the OpenAPI 3.0 specification object from JSDoc @swagger annotations.
 *
 * @returns {Object} OpenAPI 3.0 specification document.
 */
function buildSwaggerSpec () {
  return swaggerJsdoc(swaggerOptions)
}

const swaggerSpec = buildSwaggerSpec()

module.exports = {
  swaggerSpec,
  buildSwaggerSpec
}
