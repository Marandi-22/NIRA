import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput
} from 'react-native';
import * as Location from 'expo-location';
import { useAuth } from '@/contexts/AuthContext';
import { FirebaseService, Issue, IssueStatus, IssueCategory } from '@/services/firebase';

export default function VerifyIssues() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [verificationModal, setVerificationModal] = useState(false);
  const [verificationComments, setVerificationComments] = useState('');
  const [userLocation, setUserLocation] = useState<any>(null);

  useEffect(() => {
    loadVerificationIssues();
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setUserLocation(location.coords);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const loadVerificationIssues = async () => {
    try {
      // For now, load all reported issues that need verification
      // In a real app, you'd filter by proximity and user hasn't already verified
      const allIssues = await FirebaseService.getDashboardStats();

      // Mock data for verification - in real implementation, you'd query issues
      // that are in REPORTED status and within user's vicinity
      const mockVerificationIssues: Issue[] = [
        // You would replace this with actual Firestore queries
      ];

      setIssues(mockVerificationIssues);
    } catch (error) {
      console.error('Error loading verification issues:', error);
      Alert.alert('Error', 'Failed to load issues for verification');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadVerificationIssues();
  };

  const getCategoryIcon = (category: IssueCategory): string => {
    const icons = {
      [IssueCategory.POTHOLE]: '🕳️',
      [IssueCategory.GARBAGE]: '🗑️',
      [IssueCategory.STREETLIGHT]: '💡',
      [IssueCategory.WATER_SUPPLY]: '💧',
      [IssueCategory.DRAINAGE]: '🚰',
      [IssueCategory.TRAFFIC]: '🚦',
      [IssueCategory.NOISE_POLLUTION]: '🔊',
      [IssueCategory.ILLEGAL_CONSTRUCTION]: '🏗️',
      [IssueCategory.OTHER]: '📋'
    };
    return icons[category] || '📋';
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  };

  const getDistanceFromUser = (issue: Issue): string => {
    if (!userLocation || !issue.location.coordinates) return 'Unknown distance';

    const distance = calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      issue.location.coordinates.latitude,
      issue.location.coordinates.longitude
    );

    if (distance < 1) {
      return `${Math.round(distance * 1000)}m away`;
    } else {
      return `${distance.toFixed(1)}km away`;
    }
  };

  const openVerificationModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setVerificationComments('');
    setVerificationModal(true);
  };

  const submitVerification = async (isValid: boolean) => {
    if (!selectedIssue || !user) return;

    try {
      const verification = {
        userId: user.uid,
        type: 'reported' as const,
        comments: verificationComments.trim() || undefined,
        score: isValid ? 1 : -1
      };

      await FirebaseService.addVerification(selectedIssue.id!, verification);

      Alert.alert(
        'Verification Submitted',
        `Thank you for helping verify this issue! You've earned 5 civic points.`,
        [{ text: 'OK', onPress: () => {
          setVerificationModal(false);
          setSelectedIssue(null);
          loadVerificationIssues(); // Refresh the list
        }}]
      );

    } catch (error) {
      console.error('Error submitting verification:', error);
      Alert.alert('Error', 'Failed to submit verification. Please try again.');
    }
  };

  const renderIssueItem = ({ item }: { item: Issue }) => (
    <TouchableOpacity
      style={styles.issueCard}
      onPress={() => openVerificationModal(item)}
    >
      <View style={styles.issueHeader}>
        <View style={styles.categoryContainer}>
          <Text style={styles.categoryIcon}>{getCategoryIcon(item.category)}</Text>
          <Text style={styles.categoryText}>{item.category.replace('_', ' ')}</Text>
        </View>
        <View style={styles.distanceContainer}>
          <Text style={styles.distanceText}>{getDistanceFromUser(item)}</Text>
        </View>
      </View>

      <Text style={styles.issueTitle}>{item.title}</Text>
      <Text style={styles.issueDescription} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.locationContainer}>
        <Text style={styles.locationIcon}>📍</Text>
        <Text style={styles.locationText}>{item.location.address}</Text>
      </View>

      {item.photos && item.photos.length > 0 && (
        <View style={styles.photoContainer}>
          {item.photos.slice(0, 3).map((photo, index) => (
            <Image key={index} source={{ uri: photo }} style={styles.thumbnail} />
          ))}
          {item.photos.length > 3 && (
            <View style={styles.morePhotos}>
              <Text style={styles.morePhotosText}>+{item.photos.length - 3}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.issueFooter}>
        <Text style={styles.reportedBy}>
          Reported {item.reportedAt.toDate().toLocaleDateString()}
        </Text>
        <Text style={styles.verifyPrompt}>Tap to verify →</Text>
      </View>
    </TouchableOpacity>
  );

  const renderVerificationModal = () => (
    <Modal
      visible={verificationModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setVerificationModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setVerificationModal(false)}
          >
            <Text style={styles.modalCloseText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Verify Issue</Text>
          <View style={styles.modalPlaceholder} />
        </View>

        {selectedIssue && (
          <View style={styles.modalContent}>
            <View style={styles.issuePreview}>
              <Text style={styles.previewTitle}>{selectedIssue.title}</Text>
              <Text style={styles.previewCategory}>
                {getCategoryIcon(selectedIssue.category)} {selectedIssue.category.replace('_', ' ')}
              </Text>
              <Text style={styles.previewLocation}>📍 {selectedIssue.location.address}</Text>
            </View>

            {selectedIssue.photos && selectedIssue.photos.length > 0 && (
              <View style={styles.modalPhotoContainer}>
                <FlatList
                  horizontal
                  data={selectedIssue.photos}
                  keyExtractor={(item, index) => index.toString()}
                  renderItem={({ item }) => (
                    <Image source={{ uri: item }} style={styles.modalPhoto} />
                  )}
                  showsHorizontalScrollIndicator={false}
                />
              </View>
            )}

            <View style={styles.verificationSection}>
              <Text style={styles.verificationTitle}>Is this issue accurate?</Text>
              <Text style={styles.verificationSubtitle}>
                Help improve community data quality by verifying if this issue:
              </Text>

              <View style={styles.criteriaList}>
                <Text style={styles.criteriaItem}>✓ Actually exists at the reported location</Text>
                <Text style={styles.criteriaItem}>✓ Matches the category and description</Text>
                <Text style={styles.criteriaItem}>✓ Photos show the actual issue</Text>
                <Text style={styles.criteriaItem}>✓ Requires civic attention</Text>
              </View>

              <Text style={styles.commentsLabel}>Additional Comments (Optional)</Text>
              <TextInput
                style={styles.commentsInput}
                value={verificationComments}
                onChangeText={setVerificationComments}
                placeholder="Any additional details about this issue..."
                multiline
                numberOfLines={3}
                maxLength={200}
              />

              <View style={styles.verificationButtons}>
                <TouchableOpacity
                  style={[styles.verificationButton, styles.invalidButton]}
                  onPress={() => submitVerification(false)}
                >
                  <Text style={styles.invalidButtonText}>❌ Invalid Issue</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.verificationButton, styles.validButton]}
                  onPress={() => submitVerification(true)}
                >
                  <Text style={styles.validButtonText}>✅ Valid Issue</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading issues to verify...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Verify Issues</Text>
        <Text style={styles.subtitle}>Help improve community data quality</Text>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          🎯 Earn 5 civic points for each verification
        </Text>
        <Text style={styles.infoText}>
          📍 Only issues within 5km of your location
        </Text>
      </View>

      <FlatList
        data={issues}
        keyExtractor={(item) => item.id || Math.random().toString()}
        renderItem={renderIssueItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No Issues to Verify</Text>
            <Text style={styles.emptyText}>
              Great news! There are currently no issues in your area that need verification.
              Check back later or try refreshing.
            </Text>
          </View>
        }
      />

      {renderVerificationModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 10,
    color: '#6B7280',
    fontSize: 16,
  },
  header: {
    padding: 20,
    backgroundColor: '#1E3A8A',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#BFDBFE',
  },
  infoContainer: {
    backgroundColor: '#EBF4FF',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoText: {
    fontSize: 14,
    color: '#1E3A8A',
    marginBottom: 5,
  },
  listContent: {
    padding: 15,
  },
  issueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 5,
  },
  categoryText: {
    fontSize: 14,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  distanceContainer: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  distanceText: {
    fontSize: 12,
    color: '#1E3A8A',
    fontWeight: '600',
  },
  issueTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  issueDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationIcon: {
    fontSize: 14,
    marginRight: 5,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  photoContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 8,
  },
  morePhotos: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  morePhotosText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  reportedBy: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  verifyPrompt: {
    fontSize: 12,
    color: '#1E3A8A',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 40,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalCloseButton: {
    padding: 5,
  },
  modalCloseText: {
    color: '#6B7280',
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalPlaceholder: {
    width: 60,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  issuePreview: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  previewCategory: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  previewLocation: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalPhotoContainer: {
    marginBottom: 20,
  },
  modalPhoto: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginRight: 10,
  },
  verificationSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
  },
  verificationSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 15,
  },
  criteriaList: {
    marginBottom: 20,
  },
  criteriaItem: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    paddingLeft: 10,
  },
  commentsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  commentsInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    textAlignVertical: 'top',
    fontSize: 14,
  },
  verificationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  verificationButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  validButton: {
    backgroundColor: '#10B981',
  },
  invalidButton: {
    backgroundColor: '#EF4444',
  },
  validButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  invalidButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});