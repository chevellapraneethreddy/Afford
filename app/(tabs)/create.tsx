import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Film,
  Image as ImageIcon,
  Layers,
  MapPin,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TealButton } from '@/components/TealButton';
import { DesignTokens } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

const FILTERS = [
  { name: 'Original', desc: 'Natural', overlay: 'transparent' },
  { name: 'Soft Warmth', desc: 'Golden glow', overlay: 'rgba(245, 158, 11, 0.10)' },
  { name: 'Minimal Crisp', desc: 'Clean tone', overlay: 'rgba(17, 24, 39, 0.06)' },
  { name: 'Evening Light', desc: 'Calm dusk', overlay: 'rgba(15, 118, 110, 0.12)' },
  { name: 'Monochrome', desc: 'Classic B&W', overlay: 'rgba(0, 0, 0, 0.28)' },
];

const MOOD_CHIPS = ['Grateful', 'Nostalgic', 'Coffee soon?', 'Warm Bond', 'Peaceful'];
const MAX_MEDIA_ITEMS = 10;
const MAX_FILE_SIZE_BYTES = 60 * 1024 * 1024; // 60 MB safety limit

interface PickedMediaItem {
  uri: string;
  mediaType: 'image' | 'video';
}

export default function CreateScreen() {
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { user, createMultiMediaPost, createStory } = useAuth();
  const params = useLocalSearchParams<{ mode?: string }>();

  const [targetType, setTargetType] = useState<'post' | 'story'>(
    params.mode === 'story' ? 'story' : 'post'
  );
  const [lastParamMode, setLastParamMode] = useState<string | undefined>(params.mode);
  if (params.mode !== lastParamMode) {
    setLastParamMode(params.mode);
    if (params.mode === 'story' || params.mode === 'post') {
      setTargetType(params.mode);
    }
  }
  const [selectedItems, setSelectedItems] = useState<PickedMediaItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState<boolean>(false);

  const [selectedFilter, setSelectedFilter] = useState<string>('Original');
  const [caption, setCaption] = useState<string>('');
  const [isCloseFriendsOnly, setIsCloseFriendsOnly] = useState<boolean>(false);

  // Privacy-safe optional region tag (only attached when toggled on)
  const [attachRegion, setAttachRegion] = useState<boolean>(Boolean(user?.locationSharingEnabled));
  const [regionCountry, setRegionCountry] = useState<string>(user?.regionCountry || 'India');
  const [regionState, setRegionState] = useState<string>(user?.regionState || 'Telangana');
  const [regionCity, setRegionCity] = useState<string>(user?.regionCity || 'Hyderabad');
  const [regionArea, setRegionArea] = useState<string>(user?.regionArea || '');

  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [uploadProgressRatio, setUploadProgressRatio] = useState<number>(0);
  const [publishProgress, setPublishProgress] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');

  useEffect(() => {}, []);

  const safeActiveIdx = Math.min(activeIndex, Math.max(0, selectedItems.length - 1));
  const activePreview = selectedItems[safeActiveIdx] || null;
  const previewCardWidth = Math.min(screenWidth - 32, 568);

  const validateAndMapAssets = (assets: ImagePicker.ImagePickerAsset[]): PickedMediaItem[] => {
    const valid: PickedMediaItem[] = [];
    for (const asset of assets) {
      if (!asset.uri) continue;
      if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_FILE_SIZE_BYTES) {
        Alert.alert(
          'File Too Large',
          'One selected file exceeds 60 MB and was skipped.'
        );
        continue;
      }
      const lower = asset.uri.toLowerCase();
      const isVideo =
        asset.type === 'video' ||
        lower.endsWith('.mp4') ||
        lower.endsWith('.mov') ||
        lower.endsWith('.webm') ||
        lower.startsWith('data:video/');
      const mediaUri =
        !isVideo && asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
      valid.push({
        uri: mediaUri,
        mediaType: isVideo ? 'video' : 'image',
      });
    }
    return valid;
  };

  const pickMediaFromLibrary = async (append: boolean = false) => {
    setUploadError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Needed',
          'Please allow gallery access to pick photos or videos for AFFORD.'
        );
        return;
      }

      const remainingSlots = append
        ? Math.max(1, MAX_MEDIA_ITEMS - selectedItems.length)
        : MAX_MEDIA_ITEMS;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        allowsMultipleSelection: targetType === 'post',
        selectionLimit: targetType === 'post' ? remainingSlots : 1,
        quality: 0.65,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const mapped = validateAndMapAssets(result.assets);
        if (mapped.length === 0) return;

        if (append && targetType === 'post') {
          setSelectedItems((prev) => [...prev, ...mapped].slice(0, MAX_MEDIA_ITEMS));
        } else {
          setSelectedItems(mapped.slice(0, targetType === 'post' ? MAX_MEDIA_ITEMS : 1));
          setActiveIndex(0);
        }
      }
    } catch (e) {
      console.warn('Media pick error:', e);
      Alert.alert('Media Selection Error', 'Unable to pick selected media.');
    }
  };

  const takeMediaWithCamera = async () => {
    setUploadError('');
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Needed', 'Please grant camera access to capture moments.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.65,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const mapped = validateAndMapAssets([result.assets[0]]);
        if (mapped.length > 0) {
          if (targetType === 'post' && selectedItems.length > 0 && selectedItems.length < MAX_MEDIA_ITEMS) {
            setSelectedItems((prev) => [...prev, mapped[0]]);
            setActiveIndex(selectedItems.length);
          } else {
            setSelectedItems(mapped);
            setActiveIndex(0);
          }
        }
      }
    } catch (e) {
      console.warn('Camera capture error:', e);
    }
  };

  const handleRemoveItem = (idx: number) => {
    setSelectedItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (activeIndex >= next.length) {
        setActiveIndex(Math.max(0, next.length - 1));
      }
      return next;
    });
  };

  const handleMoveItem = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= selectedItems.length) return;
    setSelectedItems((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
    setActiveIndex(targetIdx);
  };

  const handleAddMood = (chip: string) => {
    setCaption((prev) => (prev ? `${prev} ${chip}` : chip));
  };

  const handlePublish = async () => {
    if (selectedItems.length === 0) {
      Alert.alert(
        'Select Media',
        'Please pick one or more photos or videos before publishing.'
      );
      return;
    }

    setIsPublishing(true);
    setUploadError('');
    setUploadProgressRatio(0.08);

    try {
      if (targetType === 'story') {
        setPublishProgress('Uploading 24h story to Supabase...');
        const first = selectedItems[0];
        await createStory(first.uri, caption, isCloseFriendsOnly, first.mediaType);
        setUploadProgressRatio(1);
        Alert.alert('Story Live', 'Your 24-hour story is now live.');
      } else {
        await createMultiMediaPost(
          selectedItems,
          caption.trim(),
          isCloseFriendsOnly,
          selectedFilter,
          attachRegion
            ? {
                country: regionCountry.trim() || undefined,
                state: regionState.trim() || undefined,
                city: regionCity.trim() || undefined,
                area: regionArea.trim() || undefined,
              }
            : undefined,
          (done, total) => {
            setUploadProgressRatio(Math.max(0.1, done / Math.max(1, total)));
            setPublishProgress(
              total > 1
                ? `Uploading media ${Math.min(done + 1, total)} of ${total}...`
                : 'Uploading memory to Supabase...'
            );
          }
        );
        Alert.alert(
          'Published',
          selectedItems.length > 1
            ? `Your memory with ${selectedItems.length} media items is now live.`
            : 'Your memory is now live on AFFORD.'
        );
      }

      setCaption('');
      setSelectedItems([]);
      setActiveIndex(0);
      setIsPreviewMode(false);
      setPublishProgress('');
      setUploadProgressRatio(0);
      router.push('/(tabs)');
    } catch (err: any) {
      const msg = err?.message || 'Upload failed. Your media & caption are preserved so you can retry.';
      setUploadError(msg);
      Alert.alert('Upload Failed', msg);
    } finally {
      setIsPublishing(false);
      setPublishProgress('');
    }
  };

  const currentFilterObj = FILTERS.find((f) => f.name === selectedFilter);
  const photoCount = selectedItems.filter((i) => i.mediaType === 'image').length;
  const videoCount = selectedItems.filter((i) => i.mediaType === 'video').length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <AppHeader />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Mode Segmented Toggle */}
          <View
            style={[
              styles.tabSelector,
              { backgroundColor: colors.inputBackground, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setTargetType('post');
                setIsPreviewMode(false);
              }}
              style={[
                styles.tabBtn,
                targetType === 'post' && { backgroundColor: colors.primaryBtnBg },
              ]}
            >
              <Film
                size={14}
                color={targetType === 'post' ? colors.primaryBtnText : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: targetType === 'post' ? colors.primaryBtnText : colors.textSecondary },
                ]}
              >
                Memory Post
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setTargetType('story');
                setIsPreviewMode(false);
                if (selectedItems.length > 1) {
                  setSelectedItems([selectedItems[0]]);
                  setActiveIndex(0);
                }
              }}
              style={[
                styles.tabBtn,
                targetType === 'story' && { backgroundColor: colors.primaryBtnBg },
              ]}
            >
              <Clock
                size={14}
                color={targetType === 'story' ? colors.primaryBtnText : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: targetType === 'story' ? colors.primaryBtnText : colors.textSecondary },
                ]}
              >
                24h Story
              </Text>
            </TouchableOpacity>
          </View>

          {/* Toggle Preview Mode when Media Selected */}
          {selectedItems.length > 0 && targetType === 'post' && (
            <View style={styles.previewBarRow}>
              <Text style={[styles.mediaSummaryLabel, { color: colors.textSecondary }]}>
                {photoCount > 0 ? `${photoCount} photo${photoCount > 1 ? 's' : ''}` : ''}
                {photoCount > 0 && videoCount > 0 ? ' · ' : ''}
                {videoCount > 0 ? `${videoCount} video${videoCount > 1 ? 's' : ''}` : ''}
              </Text>

              <TouchableOpacity
                onPress={() => setIsPreviewMode((prev) => !prev)}
                style={[
                  styles.previewToggleBtn,
                  {
                    backgroundColor: isPreviewMode ? colors.primaryBtnBg : colors.card,
                    borderColor: isPreviewMode ? colors.primaryBtnBg : colors.border,
                  },
                ]}
              >
                <Eye
                  size={13}
                  color={isPreviewMode ? colors.primaryBtnText : colors.text}
                />
                <Text
                  style={[
                    styles.previewToggleText,
                    { color: isPreviewMode ? colors.primaryBtnText : colors.text },
                  ]}
                >
                  {isPreviewMode ? 'Back to Edit' : 'Preview Post'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {isPreviewMode && selectedItems.length > 0 ? (
            /* Full Post Carousel Preview Before Publishing */
            <View
              style={[
                styles.fullPreviewCard,
                { backgroundColor: colors.card, borderColor: colors.border },
                isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
              ]}
            >
              <View style={styles.previewAuthorRow}>
                <ProfileAvatar
                  uri={user?.avatarUrl}
                  name={user?.displayName || 'You'}
                  size={36}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.previewAuthorName, { color: colors.text }]}>
                    {user?.displayName || 'You'}
                  </Text>
                  <Text style={[styles.previewAuthorMeta, { color: colors.textSecondary }]}>
                    Preview · {isCloseFriendsOnly ? 'Close Circle' : 'Public'}
                    {attachRegion && regionCity ? ` · ${regionCity}` : ''}
                  </Text>
                </View>
              </View>

              {caption.trim() ? (
                <Text style={[styles.previewCaptionText, { color: colors.text }]}>
                  {caption.trim()}
                </Text>
              ) : null}

              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / previewCardWidth);
                  setActiveIndex(Math.max(0, Math.min(selectedItems.length - 1, idx)));
                }}
              >
                {selectedItems.map((item, idx) => (
                  <View
                    key={`preview_slide_${idx}`}
                    style={[styles.previewSlide, { width: previewCardWidth - 2 }]}
                  >
                    {item.mediaType === 'video' ? (
                      Platform.OS === 'web' ? (
                        // @ts-ignore
                        <video
                          src={item.uri}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          controls
                          muted
                          playsInline
                        />
                      ) : (
                        <View style={styles.nativeVideoTile}>
                          <Film size={32} color="#FFFFFF" />
                          <Text style={styles.nativeVideoText}>Video Slide {idx + 1}</Text>
                        </View>
                      )
                    ) : (
                      <Image source={{ uri: item.uri }} style={styles.previewImage} />
                    )}
                  </View>
                ))}
              </ScrollView>

              {selectedItems.length > 1 && (
                <View style={styles.dotsRow}>
                  {selectedItems.map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        {
                          backgroundColor:
                            idx === safeActiveIdx ? colors.text : colors.border,
                          width: idx === safeActiveIdx ? 16 : 6,
                        },
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : (
            <>
              {/* Media Stage + Ordered Multi-Media Carousel Strip */}
              <View
                style={[
                  styles.mediaPreviewCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
                ]}
              >
                {activePreview ? (
                  <View>
                    <View style={styles.imageWrapper}>
                      {activePreview.mediaType === 'video' ? (
                        Platform.OS === 'web' ? (
                          // @ts-ignore
                          <video
                            src={activePreview.uri}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            controls
                            autoPlay
                            muted
                            loop
                          />
                        ) : (
                          <View
                            style={[
                              styles.previewImage,
                              {
                                backgroundColor: '#111827',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            ]}
                          >
                            <View style={styles.videoReadyCircle}>
                              <Film size={28} color="#FFFFFF" />
                            </View>
                            <Text style={styles.nativeVideoText}>
                              Video Ready ({safeActiveIdx + 1}/{selectedItems.length})
                            </Text>
                          </View>
                        )
                      ) : (
                        <Image
                          source={{ uri: activePreview.uri }}
                          style={styles.previewImage}
                        />
                      )}
                      {currentFilterObj && activePreview.mediaType !== 'video' && (
                        <View
                          style={[
                            StyleSheet.absoluteFill,
                            { backgroundColor: currentFilterObj.overlay },
                          ]}
                        />
                      )}

                      <TouchableOpacity
                        onPress={() => handleRemoveItem(safeActiveIdx)}
                        style={styles.removeMediaBtn}
                        accessibilityLabel="Remove active media item"
                      >
                        <X size={16} color="#FFFFFF" />
                      </TouchableOpacity>

                      {selectedItems.length > 1 && (
                        <View style={styles.multiBadge}>
                          <Layers size={12} color="#FFFFFF" />
                          <Text style={styles.multiBadgeText}>
                            {safeActiveIdx + 1} / {selectedItems.length}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Ordered Thumbnail & Reorder Strip */}
                    {selectedItems.length > 0 && targetType === 'post' && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.thumbStrip}
                      >
                        {selectedItems.map((item, idx) => {
                          const isSelected = idx === safeActiveIdx;
                          return (
                            <View key={`${item.uri}_${idx}`} style={styles.thumbCol}>
                              <TouchableOpacity
                                onPress={() => setActiveIndex(idx)}
                                style={[
                                  styles.thumbItem,
                                  {
                                    borderColor: isSelected ? colors.text : colors.border,
                                    borderWidth: isSelected ? 2 : 1,
                                  },
                                ]}
                              >
                                {item.mediaType === 'video' ? (
                                  <View style={styles.thumbVideoBg}>
                                    <Film size={20} color="#FFFFFF" />
                                  </View>
                                ) : (
                                  <Image source={{ uri: item.uri }} style={styles.thumbImg} />
                                )}
                                <TouchableOpacity
                                  onPress={() => handleRemoveItem(idx)}
                                  style={styles.thumbRemove}
                                >
                                  <X size={10} color="#FFFFFF" />
                                </TouchableOpacity>
                              </TouchableOpacity>

                              {/* Reorder Arrows */}
                              {selectedItems.length > 1 && (
                                <View style={styles.reorderRow}>
                                  <TouchableOpacity
                                    onPress={() => handleMoveItem(idx, -1)}
                                    disabled={idx === 0}
                                    style={[styles.reorderBtn, idx === 0 && { opacity: 0.25 }]}
                                  >
                                    <ChevronLeft size={12} color={colors.text} />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    onPress={() => handleMoveItem(idx, 1)}
                                    disabled={idx === selectedItems.length - 1}
                                    style={[
                                      styles.reorderBtn,
                                      idx === selectedItems.length - 1 && { opacity: 0.25 },
                                    ]}
                                  >
                                    <ChevronRight size={12} color={colors.text} />
                                  </TouchableOpacity>
                                </View>
                              )}
                            </View>
                          );
                        })}

                        {selectedItems.length < MAX_MEDIA_ITEMS && (
                          <TouchableOpacity
                            onPress={() => pickMediaFromLibrary(true)}
                            style={[
                              styles.addMoreSlot,
                              { backgroundColor: colors.inputBackground, borderColor: colors.border },
                            ]}
                          >
                            <Plus size={18} color={colors.text} />
                            <Text style={[styles.addMoreText, { color: colors.textSecondary }]}>
                              Add
                            </Text>
                          </TouchableOpacity>
                        )}
                      </ScrollView>
                    )}
                  </View>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => pickMediaFromLibrary(false)}
                    style={[styles.emptyMediaBox, { backgroundColor: colors.inputBackground }]}
                  >
                    <View style={[styles.uploadIconHalo, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
                      <ImageIcon size={28} color={colors.text} />
                    </View>
                    <Text style={[styles.emptyMediaTitle, { color: colors.text }]}>
                      Add Photos or Videos
                    </Text>
                    <Text style={[styles.emptyMediaSubtitle, { color: colors.textSecondary }]}>
                      {targetType === 'post'
                        ? 'Select multiple photos, multiple videos, or combine them into one memory carousel.'
                        : 'Capture a spontaneous 24-hour story moment.'}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Primary Media Picker Actions */}
                <View style={styles.mediaActionsRow}>
                  <TouchableOpacity
                    onPress={() => pickMediaFromLibrary(selectedItems.length > 0 && targetType === 'post')}
                    style={[
                      styles.mediaActionBtn,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <ImageIcon size={16} color={colors.text} />
                    <Text style={[styles.mediaActionText, { color: colors.text }]}>
                      {selectedItems.length > 0 && targetType === 'post'
                        ? 'Add Photos / Videos'
                        : 'Gallery (Photos & Videos)'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={takeMediaWithCamera}
                    style={[
                      styles.mediaActionBtn,
                      { backgroundColor: colors.inputBackground, borderColor: colors.border },
                    ]}
                  >
                    <Camera size={16} color={colors.text} />
                    <Text style={[styles.mediaActionText, { color: colors.text }]}>
                      Camera
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Caption */}
              <View
                style={[
                  styles.captionCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  isDark ? DesignTokens.shadow.cardDark : DesignTokens.shadow.cardLight,
                ]}
              >
                <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 10 }]}>
                  Memory Caption
                </Text>

                <View style={styles.moodChipsRow}>
                  {MOOD_CHIPS.map((chip, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleAddMood(chip)}
                      style={[
                        styles.moodChip,
                        { backgroundColor: colors.inputBackground, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.moodChipText, { color: colors.textSecondary }]}>
                        {chip}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  placeholder="Write what makes this moment meaningful..."
                  placeholderTextColor={colors.textMuted}
                  value={caption}
                  onChangeText={setCaption}
                  multiline
                  style={[
                    styles.captionInput,
                    {
                      backgroundColor: colors.inputBackground,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>

              {/* Clean Discoverable More Options Toggle (Avoids Clutter) */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowAdvancedOptions((prev) => !prev)}
                style={[
                  styles.moreOptionsHeader,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.moreOptionsLeft}>
                  <Sparkles size={15} color={colors.textSecondary} />
                  <Text style={[styles.moreOptionsText, { color: colors.text }]}>
                    More Options
                  </Text>
                  <Text style={[styles.moreOptionsMeta, { color: colors.textSecondary }]}>
                    {[
                      selectedFilter !== 'Original' ? selectedFilter : null,
                      isCloseFriendsOnly ? 'Close Circle' : null,
                      attachRegion && regionCity ? regionCity : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Filters, Region, Privacy'}
                  </Text>
                </View>
                {showAdvancedOptions ? (
                  <ChevronUp size={17} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={17} color={colors.textSecondary} />
                )}
              </TouchableOpacity>

              {showAdvancedOptions && (
                <View style={styles.advancedStack}>
                  {/* Image Filters */}
                  {activePreview && activePreview.mediaType === 'image' && (
                    <View
                      style={[
                        styles.captionCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 8 }]}>
                        Tone Filter
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filtersList}
                      >
                        {FILTERS.map((f) => {
                          const isSelected = selectedFilter === f.name;
                          return (
                            <TouchableOpacity
                              key={f.name}
                              onPress={() => setSelectedFilter(f.name)}
                              style={[
                                styles.filterCard,
                                {
                                  backgroundColor: isSelected
                                    ? colors.primaryBtnBg
                                    : colors.inputBackground,
                                  borderColor: isSelected ? colors.primaryBtnBg : colors.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.filterName,
                                  {
                                    color: isSelected ? colors.primaryBtnText : colors.text,
                                    fontWeight: isSelected ? '700' : '600',
                                  },
                                ]}
                              >
                                {f.name}
                              </Text>
                              <Text
                                style={[
                                  styles.filterDesc,
                                  {
                                    color: isSelected
                                      ? colors.primaryBtnText
                                      : colors.textSecondary,
                                    opacity: isSelected ? 0.85 : 1,
                                  },
                                ]}
                              >
                                {f.desc}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* Privacy-Safe Optional Region Tag */}
                  {targetType === 'post' && (
                    <View
                      style={[
                        styles.captionCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setAttachRegion((prev) => !prev)}
                        style={styles.regionToggleRow}
                      >
                        <View style={styles.audienceLeft}>
                          <MapPin size={16} color={colors.text} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.audienceTitle, { color: colors.text }]}>
                              Tag General Region
                            </Text>
                            <Text style={[styles.audienceSubtitle, { color: colors.textSecondary }]}>
                              Opt-in area discovery (no exact GPS shared)
                            </Text>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.checkbox,
                            {
                              borderColor: attachRegion ? colors.primaryBtnBg : colors.border,
                              backgroundColor: attachRegion ? colors.primaryBtnBg : 'transparent',
                            },
                          ]}
                        >
                          {attachRegion && (
                            <Check size={14} color={colors.primaryBtnText} strokeWidth={3} />
                          )}
                        </View>
                      </TouchableOpacity>

                      {attachRegion && (
                        <View style={styles.regionFieldsGrid}>
                          <TextInput
                            value={regionCountry}
                            onChangeText={setRegionCountry}
                            placeholder="Country (e.g. India)"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.regionInputHalf,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                          <TextInput
                            value={regionState}
                            onChangeText={setRegionState}
                            placeholder="State (e.g. Telangana)"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.regionInputHalf,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                          <TextInput
                            value={regionCity}
                            onChangeText={setRegionCity}
                            placeholder="City (e.g. Hyderabad)"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.regionInputHalf,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                          <TextInput
                            value={regionArea}
                            onChangeText={setRegionArea}
                            placeholder="Local Area (e.g. Kukatpally)"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.regionInputHalf,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                        </View>
                      )}
                    </View>
                  )}

                  {/* Audience / Close Circle Toggle */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setIsCloseFriendsOnly(!isCloseFriendsOnly)}
                    style={[
                      styles.audienceCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: isCloseFriendsOnly ? colors.text : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.audienceLeft}>
                      <View
                        style={[
                          styles.audienceIconCircle,
                          {
                            backgroundColor: isCloseFriendsOnly
                              ? colors.primaryBtnBg
                              : colors.inputBackground,
                          },
                        ]}
                      >
                        <Users
                          size={17}
                          color={isCloseFriendsOnly ? colors.primaryBtnText : colors.textSecondary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.audienceTitle, { color: colors.text }]}>
                          {isCloseFriendsOnly ? 'Close Circle Only' : 'Visible to Friends & Community'}
                        </Text>
                        <Text style={[styles.audienceSubtitle, { color: colors.textSecondary }]}>
                          {isCloseFriendsOnly
                            ? 'Only close circle members can view this'
                            : 'Publicly discoverable on AFFORD'}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: isCloseFriendsOnly ? colors.primaryBtnBg : colors.border,
                          backgroundColor: isCloseFriendsOnly ? colors.primaryBtnBg : 'transparent',
                        },
                      ]}
                    >
                      {isCloseFriendsOnly && (
                        <Check size={14} color={colors.primaryBtnText} strokeWidth={3} />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}

          {/* Upload Progress or Graceful Error Banner */}
          {uploadError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
              ]}
            >
              <Text style={styles.errorBannerText}>{uploadError}</Text>
            </View>
          ) : null}

          {isPublishing && publishProgress ? (
            <View
              style={[
                styles.progressCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.progressHeader}>
                <ActivityIndicator size="small" color={colors.text} />
                <Text style={[styles.progressText, { color: colors.text }]}>
                  {publishProgress}
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.inputBackground }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.round(uploadProgressRatio * 100)}%`,
                      backgroundColor: colors.primaryBtnBg,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}

          <TealButton
            title={
              isPublishing
                ? 'Publishing...'
                : targetType === 'story'
                ? 'Share 24h Story'
                : selectedItems.length > 1
                ? `Publish Memory (${selectedItems.length} items)`
                : 'Publish Memory'
            }
            onPress={handlePublish}
            loading={isPublishing}
            disabled={selectedItems.length === 0}
            fullWidth
            size="lg"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 100, gap: 14 },
  tabSelector: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabBtnText: { fontSize: 13, fontWeight: '700' },
  previewBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  mediaSummaryLabel: { fontSize: 12.5, fontWeight: '600' },
  previewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  previewToggleText: { fontSize: 12, fontWeight: '700' },
  fullPreviewCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    paddingVertical: 14,
  },
  previewAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  previewAuthorName: { fontSize: 14, fontWeight: '800' },
  previewAuthorMeta: { fontSize: 11.5, marginTop: 1 },
  previewCaptionText: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    fontSize: 14,
    lineHeight: 20,
  },
  previewSlide: {
    aspectRatio: 1.15,
    backgroundColor: '#111827',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 10,
  },
  dot: { height: 6, borderRadius: 3 },
  mediaPreviewCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 1.15,
    position: 'relative',
    backgroundColor: '#111827',
  },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  nativeVideoTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#111827',
  },
  videoReadyCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeVideoText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 6 },
  removeMediaBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(17, 24, 39, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  multiBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 24, 39, 0.78)',
  },
  multiBadgeText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  thumbStrip: { paddingHorizontal: 12, paddingTop: 12, gap: 10 },
  thumbCol: { alignItems: 'center', gap: 4 },
  thumbItem: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbImg: { width: '100%', height: '100%' },
  thumbVideoBg: {
    width: '100%',
    height: '100%',
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRemove: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderRow: { flexDirection: 'row', gap: 8 },
  reorderBtn: { padding: 2 },
  addMoreSlot: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addMoreText: { fontSize: 10.5, fontWeight: '700' },
  emptyMediaBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 24,
    margin: 12,
    borderRadius: 16,
    gap: 8,
  },
  uploadIconHalo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyMediaTitle: { fontSize: 16, fontWeight: '800' },
  emptyMediaSubtitle: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  mediaActionsRow: { flexDirection: 'row', padding: 12, gap: 10 },
  mediaActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  mediaActionText: { fontSize: 12.5, fontWeight: '700' },
  captionCard: { borderRadius: 20, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 14.5, fontWeight: '800' },
  moodChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  moodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  moodChipText: { fontSize: 11.5, fontWeight: '600' },
  captionInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 78,
    textAlignVertical: 'top',
  },
  moreOptionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  moreOptionsLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  moreOptionsText: { fontSize: 13.5, fontWeight: '700' },
  moreOptionsMeta: { fontSize: 12, flexShrink: 1 },
  advancedStack: { gap: 12 },
  filtersList: { gap: 8, paddingVertical: 2 },
  filterCard: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    minWidth: 102,
  },
  filterName: { fontSize: 12.5 },
  filterDesc: { fontSize: 10.5, marginTop: 1 },
  regionToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  regionFieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  regionInputHalf: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  audienceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  audienceLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  audienceIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audienceTitle: { fontSize: 13.5, fontWeight: '700' },
  audienceSubtitle: { fontSize: 11.5, marginTop: 1 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  errorBannerText: { color: '#991B1B', fontSize: 12.5, fontWeight: '600' },
  progressCard: {
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  progressHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressText: { fontSize: 13, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
});
