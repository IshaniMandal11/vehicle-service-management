from decimal import Decimal
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Component, Vehicle, ServiceOrder, ServiceOrderItem
from .serializers import (
    ComponentSerializer, VehicleSerializer,
    ServiceOrderSerializer, ServiceOrderItemSerializer,
)


class ComponentViewSet(viewsets.ModelViewSet):
    queryset = Component.objects.all()
    serializer_class = ComponentSerializer
    search_fields = ['name', 'description']
    filterset_fields = ['component_type']


class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    search_fields = ['license_plate', 'make', 'model', 'owner_name', 'owner_phone']


class ServiceOrderViewSet(viewsets.ModelViewSet):
    queryset = ServiceOrder.objects.select_related('vehicle').prefetch_related('items__component').all()
    serializer_class = ServiceOrderSerializer
    filterset_fields = ['status', 'vehicle']
    search_fields = ['issue_description', 'vehicle__license_plate', 'vehicle__owner_name']

    @action(detail=True, methods=['post'], url_path='add-item', url_name='add-item')
    def add_item(self, request, pk=None):
        order = self.get_object()
        if order.status == ServiceOrder.STATUS_PAID:
            return Response({'error': 'Cannot modify a paid order.'}, status=status.HTTP_400_BAD_REQUEST)

        component_id = request.data.get('component_id')
        quantity = int(request.data.get('quantity', 1))

        if not component_id:
            return Response({'error': 'component_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({'error': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            component = Component.objects.get(id=component_id)
        except Component.DoesNotExist:
            return Response({'error': 'Component not found.'}, status=status.HTTP_404_NOT_FOUND)

        existing = order.items.filter(component=component).first()
        if existing:
            existing.quantity += quantity
            existing.save()
        else:
            ServiceOrderItem.objects.create(
                service_order=order,
                component=component,
                quantity=quantity,
                price_at_time=component.price,
            )

        order.refresh_from_db()
        return Response(ServiceOrderSerializer(order).data)

    @action(detail=True, methods=['post'], url_path='remove-item', url_name='remove-item')
    def remove_item(self, request, pk=None):
        order = self.get_object()
        if order.status == ServiceOrder.STATUS_PAID:
            return Response({'error': 'Cannot modify a paid order.'}, status=status.HTTP_400_BAD_REQUEST)

        item_id = request.data.get('item_id')
        if not item_id:
            return Response({'error': 'item_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            item = order.items.get(id=item_id)
            item.delete()
        except ServiceOrderItem.DoesNotExist:
            return Response({'error': 'Item not found.'}, status=status.HTTP_404_NOT_FOUND)

        order.refresh_from_db()
        return Response(ServiceOrderSerializer(order).data)

    @action(detail=True, methods=['post'], url_path='update-status', url_name='update-status')
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        valid_statuses = [choice[0] for choice in ServiceOrder.STATUS_CHOICES]

        if new_status not in valid_statuses:
            return Response(
                {'error': f'Invalid status. Valid choices: {valid_statuses}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_status == ServiceOrder.STATUS_COMPLETED and not order.completed_at:
            order.completed_at = timezone.now()

        order.status = new_status
        order.save()
        return Response(ServiceOrderSerializer(order).data)

    @action(detail=True, methods=['post'], url_path='pay', url_name='pay')
    def pay(self, request, pk=None):
        order = self.get_object()

        if order.status == ServiceOrder.STATUS_PAID:
            return Response({'error': 'Order is already paid.'}, status=status.HTTP_400_BAD_REQUEST)

        if order.total_cost <= Decimal('0.00'):
            return Response(
                {'error': 'Cannot process payment: no charges on this order.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.status = ServiceOrder.STATUS_PAID
        order.paid_at = timezone.now()
        if not order.completed_at:
            order.completed_at = timezone.now()
        order.save()

        return Response({
            'message': 'Payment processed successfully.',
            'amount_paid': str(order.total_cost),
            'order': ServiceOrderSerializer(order).data,
        })


class DashboardView(APIView):
    def get(self, request):
        paid_orders = ServiceOrder.objects.filter(
            status=ServiceOrder.STATUS_PAID
        ).prefetch_related('items')

        total_revenue = sum(float(o.total_cost) for o in paid_orders)

        recent_orders = ServiceOrder.objects.select_related('vehicle').prefetch_related(
            'items__component'
        ).order_by('-created_at')[:5]

        return Response({
            'vehicles': Vehicle.objects.count(),
            'components': Component.objects.count(),
            'service_orders': ServiceOrder.objects.count(),
            'paid_orders': ServiceOrder.objects.filter(status=ServiceOrder.STATUS_PAID).count(),
            'pending_orders': ServiceOrder.objects.filter(status=ServiceOrder.STATUS_PENDING).count(),
            'in_progress_orders': ServiceOrder.objects.filter(status=ServiceOrder.STATUS_IN_PROGRESS).count(),
            'completed_orders': ServiceOrder.objects.filter(status=ServiceOrder.STATUS_COMPLETED).count(),
            'total_revenue': round(total_revenue, 2),
            'recent_orders': ServiceOrderSerializer(recent_orders, many=True).data,
        })


class RevenueView(APIView):
    def get(self, request, period):
        if period not in ('daily', 'monthly', 'yearly'):
            return Response({'error': 'Invalid period. Use daily, monthly, or yearly.'}, status=400)

        paid_orders = ServiceOrder.objects.filter(
            status=ServiceOrder.STATUS_PAID,
            paid_at__isnull=False,
        ).prefetch_related('items')

        revenue_map = {}
        for order in paid_orders:
            paid_at = order.paid_at
            if period == 'daily':
                key = paid_at.strftime('%Y-%m-%d')
                label = paid_at.strftime('%b %d')
            elif period == 'monthly':
                key = paid_at.strftime('%Y-%m')
                label = paid_at.strftime('%b %Y')
            else:
                key = paid_at.strftime('%Y')
                label = paid_at.strftime('%Y')

            if key not in revenue_map:
                revenue_map[key] = {'period': label, 'revenue': 0.0, 'orders': 0}

            revenue_map[key]['revenue'] += float(order.total_cost)
            revenue_map[key]['orders'] += 1

        result = [
            {'period': revenue_map[k]['period'], 'revenue': round(revenue_map[k]['revenue'], 2), 'orders': revenue_map[k]['orders']}
            for k in sorted(revenue_map.keys())
        ]
        return Response(result)
