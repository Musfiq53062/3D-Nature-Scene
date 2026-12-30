"""Build an isolated browser-compatible translation of the original desktop C++.
The native file is read, never written. Keep scene math, geometry and shaders intact.
"""
from pathlib import Path
import sys,re
source=Path(sys.argv[1]).read_text(); target=Path(sys.argv[2]); target.parent.mkdir(parents=True,exist_ok=True)
def replace(old,new):
 global source
 if source.count(old)!=1: raise ValueError(f'expected one occurrence of {old[:90]!r}, got {source.count(old)}')
 source=source.replace(old,new)
replace('#include <GL/glew.h>', '#include <GLES3/gl3.h>\n#include <emscripten.h>\n#include <functional>\n#define GLFW_INCLUDE_NONE')
source=source.replace('#version 330 core','#version 300 es\nprecision highp float;\nprecision highp int;')
source=re.sub(r'R"\(\s+#version 300 es', 'R"(#version 300 es',source)
replace('glfwWindowHint(GLFW_CONTEXT_VERSION_MINOR, 3);','glfwWindowHint(GLFW_CONTEXT_VERSION_MINOR, 0);')
replace('glfwWindowHint(GLFW_OPENGL_PROFILE, GLFW_OPENGL_CORE_PROFILE);','glfwWindowHint(GLFW_CLIENT_API, GLFW_OPENGL_ES_API);')
start=source.index(' glewExperimental = GL_TRUE;');end=source.index(' while (glGetError() != GL_NO_ERROR)',start);source=source[:start]+source[end:]
source=source.replace('glEnable(GL_MULTISAMPLE);','/* WebGL context MSAA is selected at creation. */').replace('glEnable(GL_PROGRAM_POINT_SIZE);','/* GLES point size is supplied in the vertex shader. */')
replace('glPointSize(isSnowing ? 3.0f : 3.0f);','/* Point size is supplied by weatherVS for WebGL. */')
replace('gl_Position = uMVP * vec4(pos, 1.0);\n}\n)";\nconst char* weatherFS','gl_Position = uMVP * vec4(pos, 1.0);\n gl_PointSize = 3.0;\n}\n)";\nconst char* weatherFS')
source=source.replace('glLineWidth(2.0f);','glLineWidth(1.0f);')
# Native code initializes the graphics programs once; preserve all variables by value in the heap closure.
replace(' while (!glfwWindowShouldClose(window)) {',' auto *browserFrame = new std::function<void()>([=]() mutable {\n if (glfwWindowShouldClose(window)) { emscripten_cancel_main_loop(); return; }')
replace('if(fbWidth<=0||fbHeight<=0){glfwWaitEvents();continue;}','if(fbWidth<=0||fbHeight<=0){return;}')
# WASM frontend time controls set the native global. All the original shaders/scene draw order are retained.
replace('if(!fixedTime) timeOfDay = fmod(timeOfDay + dt * timeSpeed / 86400.0f, 1.0f);','timeOfDay = fmod(timeOfDay + dt * timeSpeed / 86400.0f, 1.0f);')
start=source.index(' if(!snapshot.empty() && ++frames>=2)');end=source.index(' glDeleteProgram(progMountain)',start)
source=source[:start]+''' GLenum err=glGetError();
 if(err!=GL_NO_ERROR) { EM_ASM({document.documentElement.dataset.glError=String($0);},err); }
 glfwSwapBuffers(window); glfwPollEvents();
 EM_ASM({document.documentElement.dataset.renderer='native-wasm';document.documentElement.dataset.rendered='true';if(window.natureCaptureRequested){window.natureCaptureRequested=false;window.natureFrame=document.getElementById('canvas').toDataURL('image/png');}});
 });
 emscripten_set_main_loop_arg([](void* context){(*static_cast<std::function<void()>*>(context))();},browserFrame,30,true);
 return 0;
}
'''+source[source.index('int main(int argc,char** argv)',end):]
source+='''
extern "C" {
 EMSCRIPTEN_KEEPALIVE void browserWeather(int weather) { if(weather>=1&&weather<=6){keyCallback(nullptr, GLFW_KEY_1+weather-1,0,GLFW_PRESS,0);if(weather!=6)snowCoverage=0;weatherCurrent=weatherTarget;} }
 EMSCRIPTEN_KEEPALIVE void browserTime(float hour) { timeOfDay=glm::clamp(hour,0.0f,23.999f)/24.0f; timeSpeed=0.0f; }
 EMSCRIPTEN_KEEPALIVE void browserTimeSpeed(float speed) {timeSpeed=glm::clamp(speed,0.0f,8000.0f);}
 EMSCRIPTEN_KEEPALIVE void browserCamera(float dx,float dy,float zoom) {camAngle+=dx;camPitch=glm::clamp(camPitch+dy,0.05f,0.6f);camDist=glm::clamp(camDist+zoom,5.0f,180.0f);}
 EMSCRIPTEN_KEEPALIVE void browserToggle(int option,int on) {switch(option){case 0:showPlane=on;break;case 1:showBirds=on;break;case 2:showGrass=on;break;case 3:showAurora=on;break;case 4:showShootingStars=on;break;case 5:showHotAirBalloons=on;break;}}
 EMSCRIPTEN_KEEPALIVE void browserReset(){camAngle=-5.0f;camPitch=.15f;camDist=100.0f;timeOfDay=.33f;timeSpeed=0.0f;showPlane=true;showBirds=true;showGrass=false;showAurora=false;showShootingStars=false;showHotAirBalloons=false;browserWeather(1);}
 EMSCRIPTEN_KEEPALIVE float browserHour(){return timeOfDay*24.0f;}
}
'''
target.write_text(source)
