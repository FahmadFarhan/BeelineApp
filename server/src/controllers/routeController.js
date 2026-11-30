const mongoose = require('mongoose');
const Route = require('../models/Route');
const Pool = require('../models/Pool');
const RouteSubscription = require('../models/RouteSubscription');
const { readStore, writeStore, generateId } = require('../utils/storage');
const { matchRoutes } = require('../utils/routeMatcher');

async function getRoutes(req, res) {
  try {
    if (mongoose.connection.readyState === 1) {
      const routes = await Route.find({ isActive: true });
      // Fetch pool counts
      const routeData = await Promise.all(routes.map(async (r) => {
        const activePoolsCount = await Pool.countDocuments({
          routeId: r._id,
          status: { $in: ['open', 'waiting', 'active', 'full', 'departed'] }
        });
        return {
          ...r.toObject(),
          activePoolsCount
        };
      }));
      return res.json({ routes: routeData });
    } else {
      const store = readStore();
      const routes = (store.routes || []).filter(r => r.isActive !== false);
      const routeData = routes.map(r => {
        const count = (store.pools || []).filter(p =>
          String(p.routeId) === String(r._id) && ['open', 'waiting', 'active', 'full', 'departed'].includes(p.status)
        ).length;
        return {
          ...r,
          activePoolsCount: count
        };
      });
      return res.json({ routes: routeData });
    }
  } catch (error) {
    console.error('Error fetching routes:', error);
    res.status(500).json({ error: 'Failed to retrieve routes.' });
  }
}

async function getRouteById(req, res) {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      const route = await Route.findById(id);
      if (!route) return res.status(404).json({ error: 'Route not found.' });
      return res.json({ route });
    } else {
      const store = readStore();
      const route = store.routes.find(r => String(r._id) === String(id));
      if (!route) return res.status(404).json({ error: 'Route not found.' });
      return res.json({ route });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve route details.' });
  }
}

async function createRoute(req, res) {
  try {
    const { routeName, startingPoint, destination, estimatedFare, isTemporary, eventName, expiresAt } = req.body;

    if (!startingPoint || !destination) {
      return res.status(400).json({ error: 'Starting point and destination are required.' });
    }

    const calculatedName = routeName || `${startingPoint} → ${destination}`;
    const fare = Number(estimatedFare) || 120;

    if (mongoose.connection.readyState === 1) {
      const newRoute = new Route({
        routeName: calculatedName,
        startingPoint,
        destination,
        estimatedFare: fare,
        isTemporary: Boolean(isTemporary),
        eventName: eventName || null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: true
      });
      await newRoute.save();
      return res.status(201).json({ route: newRoute });
    } else {
      const store = readStore();
      const newRoute = {
        _id: generateId(),
        routeName: calculatedName,
        startingPoint,
        destination,
        estimatedFare: fare,
        isTemporary: Boolean(isTemporary),
        eventName: eventName || null,
        expiresAt: expiresAt || null,
        isActive: true,
        createdAt: new Date().toISOString()
      };
      store.routes.push(newRoute);
      writeStore(store);
      return res.status(201).json({ route: newRoute });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to create route.' });
  }
}

async function matchRoutesEndpoint(req, res) {
  try {
    const { pickup, destination } = req.query;
    let allRoutes = [];

    if (mongoose.connection.readyState === 1) {
      allRoutes = await Route.find({ isActive: true });
      allRoutes = allRoutes.map(r => r.toObject());
    } else {
      const store = readStore();
      allRoutes = (store.routes || []).filter(r => r.isActive !== false);
    }

    const matched = matchRoutes(pickup, destination, allRoutes);
    res.json(matched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to perform route matching.' });
  }
}

/**
 * Toggle corridor alert subscription ("Notify Me") for the authenticated student.
 * Subscriptions auto-expire in 4 hours or when a new pool is created on this corridor.
 */
async function toggleRouteSubscription(req, res) {
  try {
    const routeId = req.params.id;
    const userId = req.user.id || req.user._id;

    if (!routeId) {
      return res.status(400).json({ error: 'Route ID is required.' });
    }

    if (mongoose.connection.readyState === 1) {
      const existing = await RouteSubscription.findOne({ userId, routeId });
      if (existing) {
        await RouteSubscription.deleteOne({ _id: existing._id });
        return res.json({
          subscribed: false,
          message: 'Alert cancelled. You will no longer receive notifications for this corridor.'
        });
      } else {
        await RouteSubscription.create({ userId, routeId });
        return res.json({
          subscribed: true,
          message: 'Subscribed! You will be notified the moment a fellow student creates a pool here.'
        });
      }
    } else {
      const store = readStore();
      store.routeSubscriptions = store.routeSubscriptions || [];

      const existingIndex = store.routeSubscriptions.findIndex(
        s => String(s.userId) === String(userId) && String(s.routeId) === String(routeId)
      );

      if (existingIndex !== -1) {
        store.routeSubscriptions.splice(existingIndex, 1);
        writeStore(store);
        return res.json({
          subscribed: false,
          message: 'Alert cancelled. You will no longer receive notifications for this corridor.'
        });
      } else {
        store.routeSubscriptions.push({
          _id: generateId(),
          userId: String(userId),
          routeId: String(routeId),
          createdAt: new Date().toISOString()
        });
        writeStore(store);
        return res.json({
          subscribed: true,
          message: 'Subscribed! You will be notified the moment a fellow student creates a pool here.'
        });
      }
    }
  } catch (error) {
    console.error('Error toggling route subscription:', error);
    res.status(500).json({ error: 'Failed to update corridor alert subscription.' });
  }
}

/**
 * Get current subscription status for a corridor
 */
async function getRouteSubscriptionStatus(req, res) {
  try {
    const routeId = req.params.id;
    const userId = req.user.id || req.user._id;

    if (mongoose.connection.readyState === 1) {
      const existing = await RouteSubscription.findOne({ userId, routeId });
      return res.json({ subscribed: !!existing });
    } else {
      const store = readStore();
      const existing = (store.routeSubscriptions || []).some(
        s => String(s.userId) === String(userId) && String(s.routeId) === String(routeId)
      );
      return res.json({ subscribed: existing });
    }
  } catch (error) {
    res.json({ subscribed: false });
  }
}

module.exports = {
  getRoutes,
  getRouteById,
  createRoute,
  matchRoutesEndpoint,
  toggleRouteSubscription,
  getRouteSubscriptionStatus
};
