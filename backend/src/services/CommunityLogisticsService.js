const transportProviders = [
  {
    id: 1,
    userId: 101,
    name: 'Brian Rider',
    role: 'rider',
    phone: '254712345678',
    vehicleType: 'motorbike',
    capacityKg: 180,
    county: 'Nakuru',
    location: { latitude: -0.3031, longitude: 36.0800 },
    rating: 4.8,
    baseFee: 200,
    perKmFee: 35,
    isAvailable: true,
  },
  {
    id: 2,
    userId: 102,
    name: 'Mercy Farmer',
    role: 'farmer',
    phone: '254723456789',
    vehicleType: 'pickup',
    capacityKg: 650,
    county: 'Nakuru',
    location: { latitude: -0.2900, longitude: 36.0650 },
    rating: 4.6,
    baseFee: 350,
    perKmFee: 55,
    isAvailable: true,
  },
  {
    id: 3,
    userId: 103,
    name: 'Daniel Transport',
    role: 'rider',
    phone: '254734567890',
    vehicleType: 'tuk-tuk',
    capacityKg: 300,
    county: 'Nakuru',
    location: { latitude: -0.3150, longitude: 36.0905 },
    rating: 4.7,
    baseFee: 280,
    perKmFee: 45,
    isAvailable: true,
  },
  {
    id: 4,
    userId: 104,
    name: 'Janet Logistics',
    role: 'farmer',
    phone: '254745678901',
    vehicleType: 'tractor-trailer',
    capacityKg: 1200,
    county: 'Nakuru',
    location: { latitude: -0.2812, longitude: 36.1022 },
    rating: 4.9,
    baseFee: 450,
    perKmFee: 70,
    isAvailable: false,
  },
];

const deliveryRequests = [];
let deliveryRequestId = 1;

function toRad(value) {
  return (value * Math.PI) / 180;
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(toRad(lat1))
    * Math.cos(toRad(lat2))
    * Math.sin(dLon / 2)
    * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function estimatePrice(provider, distanceKm) {
  return Math.round(provider.baseFee + (provider.perKmFee * distanceKm));
}

export class CommunityLogisticsService {
  static getNearbyProviders({ latitude, longitude, radiusKm = 20, role = null }) {
    const nearby = transportProviders
      .filter((provider) => provider.isAvailable)
      .filter((provider) => (role ? provider.role === role : true))
      .map((provider) => {
        const distanceKm = calculateDistanceKm(
          latitude,
          longitude,
          provider.location.latitude,
          provider.location.longitude
        );

        return {
          ...provider,
          distanceKm: Number(distanceKm.toFixed(2)),
          estimatedPickupMinutes: Math.max(8, Math.round(distanceKm * 4)),
          estimatedPriceKes: estimatePrice(provider, distanceKm),
        };
      })
      .filter((provider) => provider.distanceKm <= radiusKm)
      .sort((first, second) => first.distanceKm - second.distanceKm || second.rating - first.rating);

    return nearby;
  }

  static createDeliveryRequest({
    requesterUser,
    listingId,
    toolName,
    weightKg,
    pickup,
    dropoff,
    notes,
    preferredRole,
  }) {
    const distanceKm = calculateDistanceKm(
      pickup.latitude,
      pickup.longitude,
      dropoff.latitude,
      dropoff.longitude
    );

    const candidates = this.getNearbyProviders({
      latitude: pickup.latitude,
      longitude: pickup.longitude,
      radiusKm: 35,
      role: preferredRole || null,
    }).filter((provider) => Number(provider.capacityKg || 0) >= Number(weightKg || 0));

    const assignedProvider = candidates[0] || null;

    const request = {
      id: deliveryRequestId++,
      reference: `DLV-${Date.now()}`,
      requesterUserId: Number(requesterUser.id),
      requesterName: requesterUser.fullName || requesterUser.username || 'Requester',
      listingId: listingId ? Number(listingId) : null,
      toolName: toolName || 'Farm Tool',
      weightKg: Number(weightKg) || 0,
      pickup,
      dropoff,
      notes: notes || '',
      preferredRole: preferredRole || null,
      status: assignedProvider ? 'matched' : 'pending',
      distanceKm: Number(distanceKm.toFixed(2)),
      estimatedPriceKes: assignedProvider
        ? estimatePrice(assignedProvider, distanceKm)
        : Math.round(250 + distanceKm * 50),
      assignedProvider: assignedProvider
        ? {
          id: assignedProvider.id,
          userId: assignedProvider.userId,
          name: assignedProvider.name,
          role: assignedProvider.role,
          phone: assignedProvider.phone,
          vehicleType: assignedProvider.vehicleType,
          rating: assignedProvider.rating,
          distanceKm: assignedProvider.distanceKm,
        }
        : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    deliveryRequests.unshift(request);
    return request;
  }

  static getRequestsForUser(user) {
    if (user.role === 'admin') {
      return deliveryRequests;
    }

    return deliveryRequests.filter((request) => {
      const isRequester = Number(request.requesterUserId) === Number(user.id);
      const isAssignedProvider = Number(request.assignedProvider?.userId) === Number(user.id);
      return isRequester || isAssignedProvider;
    });
  }

  static updateRequestStatus({ requestId, status, actorUser }) {
    const request = deliveryRequests.find((entry) => Number(entry.id) === Number(requestId));
    if (!request) {
      return null;
    }

    const allowed = ['matched', 'accepted', 'in-transit', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      throw new Error('Invalid logistics status');
    }

    const isAdmin = actorUser.role === 'admin';
    const isRequester = Number(request.requesterUserId) === Number(actorUser.id);
    const isAssignedProvider = Number(request.assignedProvider?.userId) === Number(actorUser.id);

    const transitionRules = {
      matched: {
        requester: ['cancelled'],
        provider: ['accepted'],
      },
      accepted: {
        requester: ['cancelled'],
        provider: ['in-transit'],
      },
      'in-transit': {
        requester: ['cancelled'],
        provider: ['delivered'],
      },
      delivered: {
        requester: [],
        provider: [],
      },
      cancelled: {
        requester: [],
        provider: [],
      },
    };

    const currentState = transitionRules[request.status] || { requester: [], provider: [] };

    let canUpdate = false;
    if (isAdmin) {
      canUpdate = true;
    } else if (isRequester) {
      canUpdate = currentState.requester.includes(status);
    } else if (isAssignedProvider) {
      canUpdate = currentState.provider.includes(status);
    }

    if (!canUpdate) {
      throw new Error('Forbidden');
    }

    request.status = status;
    request.updatedAt = new Date().toISOString();
    return request;
  }

  static getNetworkSummary() {
    const activeProviders = transportProviders.filter((provider) => provider.isAvailable).length;
    const matchedRequests = deliveryRequests.filter((request) => request.status !== 'pending').length;

    return {
      activeProviders,
      totalProviders: transportProviders.length,
      totalRequests: deliveryRequests.length,
      matchedRequests,
      completedDeliveries: deliveryRequests.filter((request) => request.status === 'delivered').length,
      avgBaseFeeKes: Math.round(
        transportProviders.reduce((sum, provider) => sum + provider.baseFee, 0) / transportProviders.length
      ),
    };
  }
}
