/**
 * Comprehensive Validation Runner
 * Runs all validation checks for the application
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function runCommand(command, description) {
  console.log(`\n🔍 ${description}...`);
  try {
    const output = execSync(command, { 
      encoding: 'utf8', 
      stdio: 'pipe',
      cwd: process.cwd()
    });
    console.log(`✅ ${description} - PASSED`);
    return true;
  } catch (error) {
    console.error(`❌ ${description} - FAILED`);
    console.error(`   Error: ${error.message}`);
    return false;
  }
}

function checkFileExists(filePath, description) {
  console.log(`\n📁 Checking ${description}...`);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${description} - EXISTS`);
    return true;
  } else {
    console.error(`❌ ${description} - MISSING`);
    return false;
  }
}

function validateConfiguration() {
  console.log('🚀 Starting Comprehensive Application Validation...\n');
  
  let validationsPassed = 0;
  let totalValidations = 0;

  // Check critical files
  const criticalFiles = [
    ['package.json', 'Package configuration'],
    ['devvit.json', 'Devvit configuration'],
    ['jest.config.js', 'Jest configuration'],
    ['src/server/app.ts', 'Server application'],
    ['src/client/App.jsx', 'Client application'],
    ['src/shared/types.ts', 'Shared types'],
    ['src/shared/scoring.ts', 'Scoring system']
  ];

  criticalFiles.forEach(([file, desc]) => {
    totalValidations++;
    if (checkFileExists(file, desc)) {
      validationsPassed++;
    }
  });

  // Run test suites
  const testCommands = [
    ['npm run test:unit -- --passWithNoTests', 'Unit Tests'],
    ['npm run test:integration -- --passWithNoTests', 'Integration Tests'],
    ['npm run test:performance -- --passWithNoTests', 'Performance Tests']
  ];

  testCommands.forEach(([command, desc]) => {
    totalValidations++;
    if (runCommand(command, desc)) {
      validationsPassed++;
    }
  });

  // Build validation
  totalValidations++;
  if (runCommand('npm run build', 'Build Process')) {
    validationsPassed++;
  }

  // Configuration validation
  console.log('\n⚙️  Validating Configuration Files...');
  
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const devvitJson = JSON.parse(fs.readFileSync('devvit.json', 'utf8'));
    
    totalValidations++;
    if (packageJson.name && packageJson.version && packageJson.scripts) {
      console.log('✅ Package.json - VALID');
      validationsPassed++;
    } else {
      console.error('❌ Package.json - INVALID');
    }

    totalValidations++;
    if (devvitJson.permissions && devvitJson.capabilities) {
      console.log('✅ Devvit.json - VALID');
      validationsPassed++;
    } else {
      console.error('❌ Devvit.json - INVALID');
    }
  } catch (error) {
    console.error('❌ Configuration validation failed:', error.message);
  }

  // Summary
  console.log('\n📊 Validation Summary');
  console.log(`   Validations Passed: ${validationsPassed}/${totalValidations}`);
  console.log(`   Success Rate: ${((validationsPassed/totalValidations) * 100).toFixed(1)}%`);
  
  if (validationsPassed === totalValidations) {
    console.log('\n🎉 ALL VALIDATIONS PASSED');
    console.log('   Application is ready for deployment');
    console.log('   All systems validated successfully');
    return true;
  } else {
    console.log('\n⚠️  SOME VALIDATIONS FAILED');
    console.log(`   ${totalValidations - validationsPassed} validations need attention`);
    console.log('   Review failed items before deployment');
    return false;
  }
}

// Run validation if called directly
if (require.main === module) {
  const success = validateConfiguration();
  process.exit(success ? 0 : 1);
}

module.exports = { validateConfiguration };