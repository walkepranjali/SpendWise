const categoryService = require('../services/categoryService');

class CategoryController {
  async getAllCategories(req, res, next) {
    try {
      const { type } = req.query;
      const categories = await categoryService.getAllCategories(req.user.id, type);
      res.status(200).json({
        success: true,
        count: categories.length,
        data: categories
      });
    } catch (error) {
      next(error);
    }
  }

  async getCategoryById(req, res, next) {
    try {
      const { id } = req.params;
      const category = await categoryService.getCategoryById(id, req.user.id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Category not found.'
        });
      }
      res.status(200).json({
        success: true,
        data: category
      });
    } catch (error) {
      next(error);
    }
  }

  async createCategory(req, res, next) {
    try {
      const { name, color, type } = req.body;
      const created = await categoryService.createCategory(req.user.id, { name, color, type });
      res.status(201).json({
        success: true,
        message: 'Category created successfully.',
        data: created
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(req, res, next) {
    try {
      const { id } = req.params;
      const { name, color, type } = req.body;
      const updated = await categoryService.updateCategory(id, req.user.id, { name, color, type });
      res.status(200).json({
        success: true,
        message: 'Category updated successfully.',
        data: updated
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(req, res, next) {
    try {
      const { id } = req.params;
      const result = await categoryService.deleteCategory(id, req.user.id);
      res.status(200).json({
        success: true,
        message: `Category "${result.name}" deleted successfully.`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CategoryController();
