import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

export default function StudentList() {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  
  // Mock Student Data
  const [students, setStudents] = useState([
    { id: 1, name: 'Arjun Mehta', grade: 'Grade 4-A', parent: 'Rajesh Mehta', phone: '+91 98765 43210', status: 'present', address: 'Green Valley, Plot 45' },
    { id: 2, name: 'Sanya Gupta', grade: 'Grade 2-C', parent: 'Anita Gupta', phone: '+91 98765 43211', status: 'absent', address: 'Royal Palms, B-204' },
    { id: 3, name: 'Rohan Shah', grade: 'Grade 5-B', parent: 'Mehul Shah', phone: '+91 98765 43212', status: 'pending', address: 'Skyline Apts, 12th Floor' },
    { id: 4, name: 'Priya Patel', grade: 'Grade 3-A', parent: 'Suresh Patel', phone: '+91 98765 43213', status: 'present', address: 'Lakeview Residency' },
    { id: 5, name: 'Kabir Verma', grade: 'Grade 1-B', parent: 'Vikram Verma', phone: '+91 98765 43214', status: 'pending', address: 'Orchid Gardens, Villa 12' },
    { id: 6, name: 'Isha Reddy', grade: 'Grade 4-B', parent: 'Lakshmi Reddy', phone: '+91 98765 43215', status: 'present', address: 'Crystal Plaza, D-Wing' },
  ]);

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.grade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View className="flex-1 bg-slate-50">
      {/* Header Section */}
      <View 
        className="bg-white px-6 pb-6 pt-2 rounded-b-[40px] shadow-sm border-b border-slate-100"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-slate-400 text-xs font-bold uppercase tracking-[2px]">Daily Roster</Text>
            <Text className="text-slate-900 text-3xl font-black">Students</Text>
          </View>
          <TouchableOpacity className="w-12 h-12 bg-indigo-50 rounded-2xl items-center justify-center">
            <Ionicons name="filter" size={20} color="#6366f1" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-slate-100 px-4 py-3.5 rounded-2xl border border-slate-200/50">
          <Ionicons name="search" size={20} color="#94a3b8" />
          <TextInput
            placeholder="Search by name or grade..."
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-3 font-bold text-slate-700"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView 
        className="flex-1"
        contentContainerStyle={{ padding: 24, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Row */}
        <View className="flex-row gap-3 mb-8">
          <View className="flex-1 bg-indigo-600 p-4 rounded-3xl shadow-lg shadow-indigo-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Total</Text>
            <Text className="text-white text-2xl font-black">{students.length}</Text>
          </View>
          <View className="flex-1 bg-emerald-500 p-4 rounded-3xl shadow-lg shadow-emerald-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Picked</Text>
            <Text className="text-white text-2xl font-black">{students.filter(s => s.status === 'present').length}</Text>
          </View>
          <View className="flex-1 bg-rose-500 p-4 rounded-3xl shadow-lg shadow-rose-200">
            <Text className="text-white/70 text-[10px] font-bold uppercase mb-1">Absent</Text>
            <Text className="text-white text-2xl font-black">{students.filter(s => s.status === 'absent').length}</Text>
          </View>
        </View>

        <Text className="text-slate-900 font-black text-lg mb-4">Assigned Students</Text>

        {filteredStudents.map((student) => (
          <TouchableOpacity 
            key={student.id}
            className="bg-white p-4 rounded-[28px] mb-4 shadow-sm border border-slate-100 flex-row items-center"
          >
            {/* Student Icon/Avatar */}
            <View className={`w-14 h-14 rounded-2xl items-center justify-center mr-4 ${
              student.status === 'present' ? 'bg-emerald-50' : 
              student.status === 'absent' ? 'bg-rose-50' : 
              'bg-indigo-50'
            }`}>
              <Ionicons 
                name="person" 
                size={24} 
                color={
                  student.status === 'present' ? '#10b981' : 
                  student.status === 'absent' ? '#f43f5e' : 
                  '#6366f1'
                } 
              />
              {/* Status Indicator */}
              <View className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                student.status === 'present' ? 'bg-emerald-500' : 
                student.status === 'absent' ? 'bg-rose-500' : 
                'bg-amber-400'
              }`} />
            </View>

            <View className="flex-1">
              <Text className="text-slate-900 font-bold text-base">{student.name}</Text>
              <Text className="text-slate-500 text-xs font-semibold">{student.grade}</Text>
              <View className="flex-row items-center mt-1">
                <Ionicons name="location-outline" size={12} color="#94a3b8" />
                <Text className="text-slate-400 text-[10px] ml-1 font-medium" numberOfLines={1}>
                  {student.address}
                </Text>
              </View>
            </View>

            <TouchableOpacity className="w-10 h-10 bg-slate-50 rounded-full items-center justify-center border border-slate-100">
              <Ionicons name="call" size={18} color="#6366f1" />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}

        {filteredStudents.length === 0 && (
          <View className="items-center justify-center py-20">
            <View className="w-20 h-20 bg-slate-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="search" size={40} color="#cbd5e1" />
            </View>
            <Text className="text-slate-400 font-bold">No students found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
