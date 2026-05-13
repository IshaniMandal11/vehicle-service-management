from rest_framework import serializers
from .models import Component, Vehicle, ServiceOrder, ServiceOrderItem


class ComponentSerializer(serializers.ModelSerializer):
    component_type_display = serializers.CharField(source='get_component_type_display', read_only=True)

    class Meta:
        model = Component
        fields = ['id', 'name', 'component_type', 'component_type_display', 'price', 'description', 'created_at', 'updated_at']


class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = ['id', 'license_plate', 'make', 'model', 'year', 'owner_name', 'owner_phone', 'owner_email', 'created_at', 'updated_at']


class ServiceOrderItemSerializer(serializers.ModelSerializer):
    component_name = serializers.CharField(source='component.name', read_only=True)
    component_type = serializers.CharField(source='component.component_type', read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = ServiceOrderItem
        fields = ['id', 'component', 'component_name', 'component_type', 'quantity', 'price_at_time', 'subtotal']
        read_only_fields = ['price_at_time']

    def get_subtotal(self, obj):
        return str(obj.subtotal)


class ServiceOrderSerializer(serializers.ModelSerializer):
    items = ServiceOrderItemSerializer(many=True, read_only=True)
    vehicle_info = VehicleSerializer(source='vehicle', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    parts_cost = serializers.SerializerMethodField()
    total_cost = serializers.SerializerMethodField()

    class Meta:
        model = ServiceOrder
        fields = [
            'id', 'vehicle', 'vehicle_info', 'issue_description',
            'status', 'status_display', 'labor_cost', 'notes',
            'items', 'parts_cost', 'total_cost',
            'created_at', 'updated_at', 'completed_at', 'paid_at',
        ]

    def get_parts_cost(self, obj):
        return str(obj.parts_cost)

    def get_total_cost(self, obj):
        return str(obj.total_cost)
