import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function clearAllData() {
  console.log('🗑️  Starting data cleanup...\n');

  try {
    // 1. Delete circle post comments
    console.log('Deleting circle post comments...');
    const { error: circleCommentsError } = await supabase
      .from('circle_post_comments')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (circleCommentsError) console.error('Circle comments error:', circleCommentsError);
    else console.log('✓ Circle post comments deleted');

    // 2. Delete circle post reactions
    console.log('Deleting circle post reactions...');
    const { error: circleReactionsError } = await supabase
      .from('circle_post_reactions')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (circleReactionsError) console.error('Circle reactions error:', circleReactionsError);
    else console.log('✓ Circle post reactions deleted');

    // 3. Delete circle posts
    console.log('Deleting circle posts...');
    const { error: circlePostsError } = await supabase
      .from('circle_posts')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (circlePostsError) console.error('Circle posts error:', circlePostsError);
    else console.log('✓ Circle posts deleted');

    // 4. Delete circle members
    console.log('Deleting circle members...');
    const { error: circleMembersError } = await supabase
      .from('circle_members')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (circleMembersError) console.error('Circle members error:', circleMembersError);
    else console.log('✓ Circle members deleted');

    // 5. Delete circles
    console.log('Deleting circles...');
    const { error: circlesError } = await supabase
      .from('circles')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (circlesError) console.error('Circles error:', circlesError);
    else console.log('✓ Circles deleted');

    // 6. Delete all comments
    console.log('Deleting comments...');
    const { error: commentsError } = await supabase
      .from('comments')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (commentsError) console.error('Comments error:', commentsError);
    else console.log('✓ Comments deleted');

    // 7. Delete all reactions
    console.log('Deleting reactions...');
    const { error: reactionsError } = await supabase
      .from('reactions')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (reactionsError) console.error('Reactions error:', reactionsError);
    else console.log('✓ Reactions deleted');

    // 8. Delete all posts
    console.log('Deleting posts...');
    const { error: postsError } = await supabase
      .from('daily_posts')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (postsError) console.error('Posts error:', postsError);
    else console.log('✓ Posts deleted');

    // 9. Delete all class memberships
    console.log('Deleting class memberships...');
    const { error: membershipsError } = await supabase
      .from('class_members')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (membershipsError) console.error('Memberships error:', membershipsError);
    else console.log('✓ Memberships deleted');

    // 10. Delete all classes
    console.log('Deleting classes...');
    const { error: classesError } = await supabase
      .from('classes')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (classesError) console.error('Classes error:', classesError);
    else console.log('✓ Classes deleted');

    // 6. Clear storage bucket
    console.log('Clearing storage bucket...');
    try {
      const { data: files, error: listError } = await supabase
        .storage
        .from('class-photos')
        .list();

      if (listError) {
        console.error('Storage list error:', listError);
      } else if (files && files.length > 0) {
        // Get all file paths recursively
        const getAllFiles = async (prefix = '') => {
          const { data, error } = await supabase
            .storage
            .from('class-photos')
            .list(prefix);
          
          if (error) return [];
          
          let allFiles = [];
          for (const item of data || []) {
            const path = prefix ? `${prefix}/${item.name}` : item.name;
            if (item.id) {
              // It's a file
              allFiles.push(path);
            } else {
              // It's a folder, recurse
              const subFiles = await getAllFiles(path);
              allFiles = allFiles.concat(subFiles);
            }
          }
          return allFiles;
        };

        const allFilePaths = await getAllFiles();
        
        if (allFilePaths.length > 0) {
          const { error: deleteError } = await supabase
            .storage
            .from('class-photos')
            .remove(allFilePaths);
          
          if (deleteError) {
            console.error('Storage delete error:', deleteError);
          } else {
            console.log(`✓ Deleted ${allFilePaths.length} files from storage`);
          }
        } else {
          console.log('✓ No files to delete from storage');
        }
      } else {
        console.log('✓ Storage bucket already empty');
      }
    } catch (storageError) {
      console.error('Storage operation error:', storageError);
    }

    console.log('\n✅ Data cleanup complete!');
    console.log('\nAll circles, posts, images, comments, and reactions have been deleted.');
    console.log('User profiles remain intact - users can create new circles.\n');

  } catch (error) {
    console.error('\n❌ Error during cleanup:', error);
  }
}

clearAllData();
